using System;
using System.Text;
using System.IO;
using System.Threading;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public partial class Direct {
[StructLayout(LayoutKind.Sequential)] public struct Device{public IntPtr handle;public uint type;}
[DllImport("user32.dll")] static extern uint GetRawInputDeviceList([Out] Device[] list,ref uint count,int size);
[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern uint GetRawInputDeviceInfoW(IntPtr h,uint cmd,StringBuilder name,ref uint size);
[DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]static extern SafeFileHandle CreateFileW(string name,uint access,int share,IntPtr sa,int mode,int flags,IntPtr template);
static volatile string data;
static int tick,seq;
static object sync=new object();
static int pending;
[DllImport("hid.dll")]static extern bool HidD_GetFeature(SafeFileHandle handle,byte[] data,int length);
public static string Read(){lock(sync){if(data==null||unchecked(Environment.TickCount-tick)>700)return Pad.Read();string result=data+","+pending+"]";pending=0;return result;}}
public static void Start(){var t=new Thread(Run);t.IsBackground=true;t.Start();}
static void Run(){
while(true){try{
uint count=0;int size=Marshal.SizeOf(typeof(Device));GetRawInputDeviceList(null,ref count,size);
Device[] list=new Device[count];GetRawInputDeviceList(list,ref count,size);
foreach(Device d in list){
if(d.type!=2)continue;
uint n=1024;var sb=new StringBuilder(1024);GetRawInputDeviceInfoW(d.handle,0x20000007,sb,ref n);
string name=sb.ToString().ToUpperInvariant();
if(!name.Contains("054C")||(!name.Contains("0CE6")&&!name.Contains("0DF2")))continue;
using(var h=CreateFileW(name,0x80000000,3,IntPtr.Zero,3,0,IntPtr.Zero)){
if(h.IsInvalid)continue;
using(var f=new FileStream(h,FileAccess.Read,1,false)){
byte[] a=new byte[128];int len;bool enabled=false;double bx=0,by=0;int samples=0;
while((len=f.Read(a,0,a.Length))>0){
if(len<10||(a[0]!=1&&a[0]!=49))continue;
bt=len==78||name.Contains("00001124");path=name;int p=a[0]==49?2:1,b=p+(len<64||(bt&&a[0]==1)?4:7);
if(bt&&!enabled&&a[0]==1){byte[] feature=new byte[41];feature[0]=5;HidD_GetFeature(h,feature,41);enabled=true;}
int gx=0,gy=0;
if(b==p+7&&len>=64){
 gx=BitConverter.ToInt16(a,p+15);gy=BitConverter.ToInt16(a,p+17);
 if(Math.Abs(gx)<46&&Math.Abs(gy)<46){
 double weight=1.0/Math.Min(450,++samples);
 bx+=(gx-bx)*weight;by+=(gy-by)*weight;}
 gx-=(int)bx;gy-=(int)by;
}
int bits=(a[b]>>4)|(a[b+1]<<4);
int hat=a[b]&15;
if(hat==7||hat==0||hat==1)bits|=1<<12;
if(hat>=3&&hat<=5)bits|=1<<13;
if(hat>=5&&hat<=7)bits|=1<<14;
if(hat>=1&&hat<=3)bits|=1<<15;
lock(sync){pending|=bits;data="[1356,"+(++seq)+","+len+","+a[p]*257+","+a[p+1]*257+","+a[p+2]*257+","+a[p+3]*257+","+gx+","+gy+","+bits;tick=Environment.TickCount;}
}
}
}
}
}catch(Exception){}Thread.Sleep(800);}
}
}

