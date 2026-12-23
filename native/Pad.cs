using System;
using System.Runtime.InteropServices;
public class Pad {
[DllImport("winmm.dll")]static extern int joyGetPosEx(int id,[In,Out] int[] state);
[DllImport("winmm.dll",CharSet=CharSet.Unicode)]static extern int joyGetDevCapsW(int id,byte[] caps,int size);
public static string Read(){
for(int i=0;i<16;i++){
int[] a=new int[13];a[0]=52;a[1]=255;
if(joyGetPosEx(i,a)!=0)continue;
byte[] b=new byte[728];joyGetDevCapsW(i,b,b.Length);
if(BitConverter.ToUInt16(b,0)!=1356)continue;return "["+BitConverter.ToUInt16(b,0)+","+string.Join(",",a)+"]";
}return "null";}
}

