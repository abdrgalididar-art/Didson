#include <jni.h>
#include <llama.h>
#include <mutex>
extern "C" JNIEXPORT jstring JNICALL Java_org_didson_ego_MainActivity_nativeProbe(JNIEnv* env, jobject) {
 static std::once_flag once;
 std::call_once(once, [] { llama_backend_init(); });
 const char* info = llama_print_system_info();
 return env->NewStringUTF(info ? info : "llama.cpp initialized");
}
