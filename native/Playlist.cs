using System;
using System.IO;

// Keep the menu and combat on the same timeline. Shuffle without replacement.
class Playlist {
 readonly Random random;
 readonly int[] bag;
 int remaining,last=-1;
 public Playlist(int count,int previous,Random rng){
  random=rng;bag=new int[count];last=previous;
 }
 public int Next(){
  if(remaining==0){
   remaining=bag.Length;
   for(int i=0;i<remaining;i++){
    int j=random.Next(i+1);bag[i]=bag[j];bag[j]=i;
   }
   if(bag[remaining-1]==last){
    int j=random.Next(remaining-1);
    bag[remaining-1]=bag[j];bag[j]=last;
   }
  }
  return last=bag[--remaining];
 }
}
