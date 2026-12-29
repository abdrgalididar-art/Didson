#include <algorithm>
#include <jni.h>
#include <llama.h>
#include <mutex>
#include <memory>
#include <string>
static std::mutex model_mutex;
static std::unique_ptr<llama_model,decltype(&llama_model_free)> cached(nullptr,llama_model_free);
static std::string cached_path;
static std::once_flag backend_once;
static void init_backend(){std::call_once(backend_once, [] { llama_backend_init(); });}
extern "C" JNIEXPORT jstring JNICALL Java_org_didson_genesis_MainActivity_nativeProbe(JNIEnv* env, jobject) {
 init_backend();
 const char* info = llama_print_system_info();
 return env->NewStringUTF(info ? info : "llama.cpp initialized");
}

extern "C" JNIEXPORT jstring JNICALL Java_org_didson_genesis_MainActivity_nativeInspect(JNIEnv* env,jobject,jstring path){
 init_backend();
 std::lock_guard<std::mutex> guard(model_mutex);cached.reset();cached_path.clear();
 const char* p=env->GetStringUTFChars(path,nullptr);
 if(!p)return nullptr;
 auto params=llama_model_default_params();
 params.n_gpu_layers=0;
 auto* model=llama_model_load_from_file(p,params);
 env->ReleaseStringUTFChars(path,p);
 if(!model)return env->NewStringUTF("Не удалось загрузить GGUF");
 char desc[512]={};
 llama_model_desc(model,desc,sizeof(desc));
 llama_model_free(model);
 return env->NewStringUTF(desc);
}

#include <vector>
#include <string>
#include <memory>
#include <atomic>
static std::atomic<bool> stopped{false};
extern "C" JNIEXPORT void JNICALL Java_org_didson_genesis_MainActivity_nativeStop(JNIEnv*,jobject){stopped=true;}
extern "C" JNIEXPORT jbyteArray JNICALL Java_org_didson_genesis_MainActivity_nativeGenerate(JNIEnv* env,jobject self,jstring path,jbyteArray input,jint threads,jbyteArray instruction){
 init_backend();std::lock_guard<std::mutex> guard(model_mutex);stopped=false;
 auto bytes=[&](const std::string& s){auto a=env->NewByteArray(s.size());if(a)env->SetByteArrayRegion(a,0,s.size(),reinterpret_cast<const jbyte*>(s.data()));return a;};
 const char* p=env->GetStringUTFChars(path,nullptr);if(!p)return nullptr;
 auto mp=llama_model_default_params();mp.n_gpu_layers=0;
 if(!cached||cached_path!=p){cached.reset();cached.reset(llama_model_load_from_file(p,mp));cached_path=p;}
 auto* model=cached.get();
 env->ReleaseStringUTFChars(path,p);
 if(!model)return bytes("Ошибка загрузки модели");
 auto cp=llama_context_default_params();cp.n_ctx=2048;cp.n_batch=512;cp.n_threads=threads;cp.n_threads_batch=threads;
 std::unique_ptr<llama_context,decltype(&llama_free)> ctx(llama_init_from_model(model,cp),llama_free);
 if(!ctx)return bytes("Ошибка создания контекста");
 std::string prompt(env->GetArrayLength(input),'\0');env->GetByteArrayRegion(input,0,prompt.size(),reinterpret_cast<jbyte*>(prompt.data()));
 const bool chatting=instruction!=nullptr;
 if(chatting){
    std::string system(env->GetArrayLength(instruction),'\0');
    env->GetByteArrayRegion(instruction,0,system.size(),reinterpret_cast<jbyte*>(system.data()));
    const char* tmpl=llama_model_chat_template(model);
    llama_chat_message turns[]={{"system",system.c_str()},{"user",prompt.c_str()}};
    std::vector<char> buf(2*(system.size()+prompt.size())+1024);
    int used=llama_chat_apply_template(tmpl,turns,2,true,buf.data(),static_cast<int32_t>(buf.size()));
    if(used>0&&static_cast<size_t>(used)<buf.size()){
       prompt.assign(buf.data(),static_cast<size_t>(used));
    }else{
       prompt="<|im_start|>system\n"+system+"<|im_end|>\n<|im_start|>user\n"+prompt+"<|im_end|>\n<|im_start|>assistant\n";
    }
 }
 auto vocab=llama_model_get_vocab(model);
 int n=llama_tokenize(vocab,prompt.data(),prompt.size(),nullptr,0,true,true);
 if(n>=0||-n>1536)return bytes("Слишком длинный запрос");
 std::vector<llama_token> tokens(-n);
 n=llama_tokenize(vocab,prompt.data(),prompt.size(),tokens.data(),tokens.size(),true,true);
 if(n<=0)return bytes("Ошибка токенизации");
 for(int i=0;i<n;i+=512){if(stopped)return bytes("Остановлено");int count=std::min(512,n-i);if(llama_decode(ctx.get(),llama_batch_get_one(tokens.data()+i,count)))return bytes("Ошибка обработки запроса");}
 std::unique_ptr<llama_sampler,decltype(&llama_sampler_free)> sampler(llama_sampler_init_greedy(),llama_sampler_free);
 auto cls=env->GetObjectClass(self);auto callback=env->GetMethodID(cls,"onNativeProgress","([B)V");
 std::string result;
 for(int i=0;i<(chatting?112:32)&&!stopped;i++){
 auto token=llama_sampler_sample(sampler.get(),ctx.get(),-1);
 if(llama_vocab_is_eog(vocab,token))break;
 char piece[256];int len=llama_token_to_piece(vocab,token,piece,sizeof(piece),0,false);
 if(len>0)result.append(piece,len);
 if(chatting&&(result.find("<|im_end|>")!=std::string::npos||result.find("<end_of_turn>")!=std::string::npos))break;
 if(!chatting&&callback&&i%4==0){auto a=bytes(result);if(a){env->CallVoidMethod(self,callback,a);env->DeleteLocalRef(a);}if(env->ExceptionCheck()){env->ExceptionClear();break;}}
 if(llama_decode(ctx.get(),llama_batch_get_one(&token,1)))break;
 }
 if(chatting&&stopped)return bytes("");
 return bytes(result.empty()?"Нет ответа":result);
}

extern "C" JNIEXPORT jfloatArray JNICALL Java_org_didson_genesis_MainActivity_nativeEmbed(JNIEnv* env,jobject,jstring path,jbyteArray input,jint threads){
 init_backend();std::lock_guard<std::mutex> guard(model_mutex);
 const char* p=env->GetStringUTFChars(path,nullptr);if(!p)return nullptr;
 if(!cached||cached_path!=p){cached.reset();auto mp=llama_model_default_params();mp.n_gpu_layers=0;cached.reset(llama_model_load_from_file(p,mp));cached_path=p;}
 env->ReleaseStringUTFChars(path,p);if(!cached)return nullptr;
 auto cp=llama_context_default_params();cp.n_ctx=512;cp.n_batch=512;cp.n_ubatch=512;cp.n_threads=threads;cp.n_threads_batch=threads;cp.embeddings=true;cp.pooling_type=LLAMA_POOLING_TYPE_NONE;
 std::unique_ptr<llama_context,decltype(&llama_free)> ctx(llama_init_from_model(cached.get(),cp),llama_free);if(!ctx)return nullptr;
 std::string s(env->GetArrayLength(input),' ');env->GetByteArrayRegion(input,0,s.size(),reinterpret_cast<jbyte*>(s.data()));
 auto vocab=llama_model_get_vocab(cached.get());int n=llama_tokenize(vocab,s.data(),s.size(),nullptr,0,true,false);if(n>=0||-n>512)return nullptr;
 std::vector<llama_token> tokens(-n);n=llama_tokenize(vocab,s.data(),s.size(),tokens.data(),tokens.size(),true,false);if(n<=0)return nullptr;
 if(llama_decode(ctx.get(),llama_batch_get_one(tokens.data(),n)))return nullptr;
 const float* e=llama_get_embeddings_ith(ctx.get(),-1);int dim=llama_model_n_embd(cached.get());if(!e||dim<=0)return nullptr;
 auto out=env->NewFloatArray(dim);if(out)env->SetFloatArrayRegion(out,0,dim,e);return out;
}
