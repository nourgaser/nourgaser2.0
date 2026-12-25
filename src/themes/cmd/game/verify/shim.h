#include <iostream>
#include <thread>
#include <chrono>
#include <cstdlib>
#include <ctime>
#include <time.h>
#include <cmath>
#include <limits>
#include <string>
#include <vector>
#include <sstream>
#include <iomanip>
static long long g_vms = 0; static long long g_t0 = 1700000000; static unsigned int g_hold = 1;
inline void shim_srand(unsigned s){ g_hold = s; }
inline int shim_rand(){ g_hold = g_hold*214013u + 2531011u; return (g_hold>>16)&0x7fff; }
inline long long shim_time(void*){ return g_t0 + g_vms/1000; }
inline int shim_system(const char*){ std::cout << '\x03'; return 0; }
namespace std { namespace this_thread {
inline void shim_sleep_for(const std::chrono::milliseconds& d){ long long ms=d.count(); if(ms>0){ g_vms+=ms; std::cout<<'\x01'<<ms<<'\x02'; } }
}}
struct ShimInit { ShimInit(){ if(getenv("T0")) g_t0=atoll(getenv("T0")); if(getenv("VMS")) g_vms=atoll(getenv("VMS")); } } g_shim_init;
#define rand shim_rand
#define srand shim_srand
#define time shim_time
#define system shim_system
#define sleep_for shim_sleep_for
