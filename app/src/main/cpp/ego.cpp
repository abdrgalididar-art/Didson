#include <jni.h>
#include <llama.h>
#include <mutex>
static std::once_flag backend_once;
static void init_backend(){std::call_once(backend_once, [] { llama_backend_init(); });}
extern "C" JNIEXPORT jstring JNICALL Java_org_didson_ego_MainActivity_nativeProbe(JNIEnv* env, jobject) {
 init_backend();
 const char* info = llama_print_system_info();
 return env->NewStringUTF(info ? info : "llama.cpp initialized");
}

extern "C" JNIEXPORT jstring JNICALL Java_org_didson_ego_MainActivity_nativeInspect(JNIEnv* env,jobject,jstring path){
 init_backend();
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
