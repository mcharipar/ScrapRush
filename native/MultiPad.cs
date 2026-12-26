using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Reflection;
using System.Threading;
using System.Collections.Generic;
public static class MultiPad {
 const string DLL="SDL3.dll";
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern IntPtr LoadLibraryW(string file);
 [DllImport(DLL)] static extern byte SDL_Init(uint flags);
 [DllImport(DLL)] static extern byte SDL_SetHint(string key,string value);
 [DllImport(DLL)] static extern void SDL_PumpEvents();
 [DllImport(DLL)] static extern void SDL_UpdateGamepads();
 [DllImport(DLL)] static extern IntPtr SDL_GetGamepads(out int count);
 [DllImport(DLL)] static extern void SDL_free(IntPtr data);
 [DllImport(DLL)] static extern IntPtr SDL_OpenGamepad(int id);
 [DllImport(DLL)] static extern void SDL_CloseGamepad(IntPtr p);
 [DllImport(DLL)] static extern byte SDL_GamepadConnected(IntPtr p);
 [DllImport(DLL)] static extern ushort SDL_GetGamepadVendorForID(int id);
 [DllImport(DLL)] static extern ushort SDL_GetGamepadProductForID(int id);
 [DllImport(DLL)] static extern int SDL_GetGamepadType(IntPtr p);
 [DllImport(DLL)] static extern short SDL_GetGamepadAxis(IntPtr p,int axis);
 [DllImport(DLL)] static extern byte SDL_GetGamepadButton(IntPtr p,int button);
 [DllImport(DLL)] static extern uint SDL_GetGamepadProperties(IntPtr p);
 [DllImport(DLL)] static extern byte SDL_GetBooleanProperty(uint id,string name,byte fallback);
 [DllImport(DLL)] static extern byte SDL_RumbleGamepad(IntPtr p,ushort lo,ushort hi,uint ms);
 [DllImport(DLL)] static extern byte SDL_SetGamepadSensorEnabled(IntPtr p,int sensor,byte enabled);
 [DllImport(DLL)] static extern byte SDL_GetGamepadSensorData(IntPtr p,int sensor,[Out] float[] values,int count);
 class Controller {
  public float[] gyro;
  public string motion="";
  public int id,profile,bits,pending;
  public bool capable,rumbling;
  public IntPtr handle;
  public int[] axes=new int[4];
  public int last=-1,stamp;
 }
 static int[] map={0,1,2,3,9,10,-1,-1,4,6,7,8,11,12,13,14};
 static object gate=new object();
 static List<Controller> list=new List<Controller>();
 public static volatile int target;
 public static string Read(){
  lock(gate){
   var rows=new List<string>();
   foreach(var p in list){
    rows.Add("["+p.id+","+p.profile+","+p.bits+","+p.pending+","+string.Join(",",p.axes)+","+(p.capable?1:0)+p.motion+"]");p.pending=0;
   }
   return "["+string.Join(",",rows)+"]";
  }
 }
 public static void Start(){var t=new Thread(Load);t.IsBackground=true;t.Start();}
 static void Load(){
  try{
   var asm=Assembly.GetExecutingAssembly();
   string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SiegeScrapRush","SDL-3.4.22");
   Directory.CreateDirectory(dir);
   string path=Path.Combine(dir,DLL);
   byte[] bytes;
   using(var src=asm.GetManifestResourceStream("sdl"))using(var mem=new MemoryStream()){src.CopyTo(mem);bytes=mem.ToArray();}
   if(!File.Exists(path)||!System.Linq.Enumerable.SequenceEqual(bytes,File.ReadAllBytes(path))){
    File.WriteAllBytes(path,bytes);
   }
   using(var license=new StreamReader(asm.GetManifestResourceStream("sdlLicense")))File.WriteAllText(Path.Combine(dir,"LICENSE.txt"),license.ReadToEnd());
   if(LoadLibraryW(path)==IntPtr.Zero)return;
   Run();
  }catch(Exception e){Console.Error.WriteLine(e.Message);}
 }
 static void Scan(){
  int count;
  var arr=SDL_GetGamepads(out count);
  try{
   for(int i=0;i<count;i++){
    int id=Marshal.ReadInt32(arr,i*4);
    int vid=SDL_GetGamepadVendorForID(id),pid=SDL_GetGamepadProductForID(id);
    if(vid==0x54c&&(pid==0xce6||pid==0xdf2)||list.Exists(c=>c.id==id))continue;
    var h=SDL_OpenGamepad(id);if(h==IntPtr.Zero)continue;
    int type=SDL_GetGamepadType(h);
    var pad=new Controller{id=id,handle=h,profile=vid==0x2dc8?3:vid==0x057e||type>=7&&type<=10?2:vid==0x54c||type>=4&&type<=6?4:1};
    if(SDL_SetGamepadSensorEnabled(h,2,1)!=0)pad.gyro=new float[3];
    pad.capable=SDL_GetBooleanProperty(SDL_GetGamepadProperties(h),"SDL.joystick.cap.rumble",0)!=0;
    lock(gate)list.Add(pad);
   }
  }finally{if(arr!=IntPtr.Zero)SDL_free(arr);}
 }
 static void Run(){
  SDL_SetHint("SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS","1");
  SDL_SetHint("SDL_GAMECONTROLLER_USE_BUTTON_LABELS","0");
  SDL_SetHint("SDL_JOYSTICK_HIDAPI_PS5","0");
  SDL_SetHint("SDL_JOYSTICK_ENHANCED_REPORTS","1");
  if(SDL_Init(0x2000)==0)return;
  int scan=unchecked(Environment.TickCount-2000);
  while(true){
   SDL_PumpEvents();SDL_UpdateGamepads();
   int now=Environment.TickCount;
   if(unchecked(now-scan)>600){Scan();scan=now;}
   for(int j=list.Count-1;j>=0;j--){
    var p=list[j];IntPtr h=p.handle;
    if(SDL_GamepadConnected(h)==0){lock(gate)list.RemoveAt(j);SDL_CloseGamepad(h);continue;}
    int bits=0;
    for(int i=0;i<16;i++){
     if(map[i]<0?SDL_GetGamepadAxis(h,i-2)>7200:SDL_GetGamepadButton(h,map[i])!=0)bits|=1<<i;
    }
    lock(gate){
     if(p.gyro!=null)p.motion=SDL_GetGamepadSensorData(h,2,p.gyro,3)!=0?
      ","+(int)(p.gyro[0]*10000)+","+(int)(p.gyro[1]*10000):"";
     p.pending|=bits&~p.bits;p.bits=bits;
     for(int a=0;a<4;a++)p.axes[a]=SDL_GetGamepadAxis(h,a);
    }
    int f=target==p.id?Direct.MotorPhase():0;
    if(p.capable&&(f!=p.last||(f>0&&unchecked(now-p.stamp)>200))){
     if(f!=0||p.rumbling){
      byte[] pair=Direct.Motors(f);
      if(SDL_RumbleGamepad(h,(ushort)(pair[1]*257),(ushort)(pair[0]*257),f==0?0u:320u)==0)p.capable=false;
     }
     p.rumbling=f>0;p.last=f;p.stamp=now;
    }
   }
   Thread.Sleep(4);
  }
 }
}
