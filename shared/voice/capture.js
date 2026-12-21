// Buffer raw mono PCM in the audio thread. Outputs stay silent.
class MissyInput extends AudioWorkletProcessor {
 constructor(){super();this.data=new Float32Array(1600);this.at=0;this.start=0}
 process(inputs){
  const samples=inputs[0]?.[0];
  if(samples)for(const x of samples){
   if(!this.at)this.start=currentTime;
   this.data[this.at++]=x;
   if(this.at===this.data.length){
    this.port.postMessage({samples:this.data,at:this.start},[this.data.buffer]);
    this.data=new Float32Array(1600);this.at=0;this.start=0;
   }
  }
  return true;
 }
}
registerProcessor('missy-input',MissyInput);
