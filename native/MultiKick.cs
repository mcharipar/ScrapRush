using System;
using System.Threading;
using Microsoft.Win32.SafeHandles;
public partial class Direct {
[System.Runtime.InteropServices.DllImport("kernel32.dll",SetLastError=true)]
static extern bool WriteFile(SafeFileHandle h,byte[] a,int len,out int written,IntPtr ov);
[System.Runtime.InteropServices.DllImport("hid.dll",SetLastError=true)] static extern bool HidD_SetOutputReport(SafeFileHandle h,byte[] buffer,int size);
static volatile string path;
static volatile bool bt;
static volatile int mode,until,heartbeat,force,started;
static int serial;
public static volatile string status="idle";
static readonly object gate=new object();
public static void Effect(int m,int f){
 lock(gate){
 mode=m;heartbeat=Environment.TickCount;
 if(f<0){force=0;until=heartbeat;return;}
 if(f==0)return;
 bool impact=force==3&&unchecked(until-heartbeat)>0;
 if(impact&&f!=3)return;
 // Brief release makes consecutive hits distinct at full motor output.
 started=unchecked(heartbeat+(impact?46:0));
 until=unchecked(started+(f==5?302:f==6?80:f==3?1260:f==7?75:f==8?690:f==1?49:f==2?505:1600));
 force=f;
 }}
static int Phase(int now){
 int elapsed=unchecked(now-started);
 if(elapsed<0||unchecked(until-now)<=0)return 0;
 switch(force){
 // 5 and 6 are input events. Phase 5 remains the damage test tail.
 case 5: return elapsed<116?12:elapsed<166?0:elapsed<217?13:14;
 case 6: return elapsed<32?15:elapsed<44?0:11;
 case 3: return elapsed<385?3:elapsed<459?0:elapsed<720?3:elapsed<797?0:elapsed<1005?3:elapsed<1065?0:3;
 case 4: return elapsed<620?4:elapsed<970?0:5;
 case 8: return elapsed<340?8:elapsed<444?0:elapsed<526?10:elapsed<580?0:8;
 case 2: return elapsed<236?2:elapsed<351?0:9;
 case 7: return elapsed<27?7:11;
 default: return force;
 }}
public static int MotorPhase(){
 lock(gate){int now=Environment.TickCount;return unchecked(now-heartbeat)<850?Phase(now):0;}
}
public static volatile int power=100;
public static byte[] Motors(int f){
 var a=Report(false,0,f);return new byte[]{a[3],a[4]};
}
static byte[] Report(bool wireless,int m,int f){
var a=new byte[wireless?78:48];int k=wireless?3:1;
if(wireless){a[0]=49;a[1]=(byte)((serial++&15)<<4);a[2]=16;}else a[0]=2;
// Explicit zero-motor packets stop each pulse without clearing trigger settings.
a[k]=(byte)(f==5?15:14);if(f!=5)a[k+38]=4;
a[k+2]=(byte)(f==12?171:f==13?250:f==14?54:f==15?255:f==7?242:f==11?126:f==8?109:f==9?236:f==10?255:f==1?255:f==2?255:f==3?255:f==5?115:f==4?255:0);
a[k+3]=(byte)(f==12?255:f==13?65:f==14?119:f==15?36:f==7?86:f==11?145:f==8?255:f==9?155:f==10?65:f==1?174:f==2?252:f==3?255:f==5?115:f==4?255:0);
a[k+2]=(byte)(a[k+2]*power/100);
a[k+3]=(byte)(a[k+3]*power/100);
a[k+10]=a[k+21]=5;
bool rivet=m==7,tesla=m==8;
bool spray=m==5,bolt=m==6;
if(spray)m=3;if(bolt)m=4;
if(m>0){
a[k+21]=1;a[k+22]=52;a[k+23]=(byte)(m==3?28:m==4?119:m==1?45:95);
a[k+10]=0x25;int zone=(1<<(m==3?2:m==4?6:m==1?3:4))|(1<<(m==3?4:m==4?8:7));
a[k+11]=(byte)zone;a[k+12]=(byte)(zone>>8);a[k+13]=(byte)(m==3?0:m==4?7:m==1?3:6);
// Rivet breaks late against a stiff wall. Tesla has a short light take-up.
if(rivet||tesla){
 int zones=rivet?(1<<5)|(1<<8):(1<<2)|(1<<5);
 a[k+11]=(byte)zones;a[k+12]=(byte)(zones>>8);a[k+13]=(byte)(rivet?7:1);
 a[k+23]=(byte)(rivet?88:32);
}
if(bolt){a[k+10]=1;a[k+11]=143;a[k+12]=190;a[k+13]=0;}
if(rivet&&f==12||tesla&&(f==15||f==11)||spray||f==1&&m==1||f==2&&m==2||f==8&&m==4){
 a[k+10]=0x26;a[k+11]=252;a[k+12]=3;
 int strength=tesla?4:spray?3:m==1?5:7;
 int packed=0;for(int j=2;j<10;j++)packed|=strength<<(3*j);
 for(int j=0;j<4;j++)a[k+13+j]=(byte)(packed>>(8*j));
 a[k+19]=(byte)(tesla?36:rivet?12:spray?24:m==1?16:m==2?10:7);
}
}
if(wireless){
uint crc=0xffffffff;
for(int i=-1;i<74;i++){crc^=i<0?0xa2u:a[i];for(int j=0;j<8;j++)crc=(crc>>1)^((crc&1)!=0?0xedb88320u:0u);}
Array.Copy(BitConverter.GetBytes(~crc),0,a,74,4);}
return a;
}
public static void Output(){
var t=new Thread(delegate(){
int last=0,stamp=0;
SafeFileHandle h=null;string current=null;
while(true){
Thread.Sleep(4);int now=Environment.TickCount,m,f;
lock(gate){bool live=unchecked(now-heartbeat)<850;m=live?mode:0;f=live?Phase(now):0;}
if(MultiPad.target!=0){m=0;f=0;}
if(path==null||((m*16+f)==last&&(last==0||unchecked(now-stamp)<480)))continue;
if(h==null||h.IsInvalid||current!=path){if(h!=null)h.Dispose();current=path;h=CreateFileW(current,0xc0000000,3,IntPtr.Zero,3,0,IntPtr.Zero);}
if(!Send(h,Report(bt,m,f))){status="unavailable";h.Dispose();h=null;Thread.Sleep(200);continue;}
status="sent";last=m*16+f;stamp=now;}
});t.IsBackground=true;t.Start();}
static bool Send(SafeFileHandle h,byte[] a){
int w;return !h.IsInvalid&&((WriteFile(h,a,a.Length,out w,IntPtr.Zero)&&w==a.Length)||HidD_SetOutputReport(h,a,a.Length));}
}
