program voice_command_check
 use, intrinsic :: iso_c_binding, only: c_int,c_int8_t
 use native_ui, only: voice_intent, native_voice_intent, native_voice_target, voice_command, vc_reply
 use native_model, only: current,nh,running,p_runs,maxruns
 implicit none
 integer(c_int)::target(4)
 integer(c_int8_t)::bytes(190)
 integer::i
 character(len=*),parameter::cmd='Missy stop run'
 bytes=0
 do i=1,len(cmd)
  bytes(i)=int(iachar(cmd(i:i)),c_int8_t)
 end do
 if(native_voice_intent(bytes,int(len(cmd),c_int))/=2)error stop 'ABI exact stop'
 if(native_voice_intent(bytes,191_c_int)/=0)error stop 'ABI length'
 bytes(1)=-1
 if(native_voice_intent(bytes,int(len(cmd),c_int))/=0)error stop 'ABI character'
 if(voice_intent('Computer start run')/=1.or.voice_intent('MISSY stop run.')/=2)error stop 'valid'
 if(voice_intent('Missy stop speaking')/=3.or.voice_intent('Missy stop narration')/=3)error stop 'speech'
 if(voice_intent('Missy status report')/=9.or.voice_intent('Computer check the controls')/=10)error stop 'read only'
 if(voice_intent('Missy do not start run')/=0.or.voice_intent('Missy do not stop run')/=0)error stop 'negation'
 if(voice_intent('Computer startle')/=0.or.voice_intent('Missy stopwatch')/=0)error stop 'word prefix'
 if(voice_intent('Missy start run then stop run')/=0.or.voice_intent('Missy stop')/=0)error stop 'ambiguous'
 if(voice_intent('Missy missy start run')/=0.or.voice_intent('who said missy start run')/=0)error stop 'wake'
 if(voice_intent('Computer')/=0.or.voice_intent('start run')/=0)error stop 'missing address or action'
 running=.false.;nh=0;p_runs=2
 call native_voice_target(1_c_int,target)
 if(any(target(1:3)/=[1,1,2]))error stop 'start batch target'
 call native_voice_target(2_c_int,target)
 if(target(1)/=0)error stop 'idle stop'
 call voice_command('Missy do not start run')
 if(running)error stop 'negation changed idle state'
 call voice_command('Computer startle')
 if(running)error stop 'prefix changed idle state'
 nh=maxruns
 call native_voice_target(1_c_int,target)
 if(target(1)/=0)error stop 'full'
 nh=0;current%serial=3;running=.true.
 call native_voice_target(2_c_int,target)
 if(any(target(1:2)/=[2,3]))error stop 'wrong stop target'
 call native_voice_target(1_c_int,target)
 if(target(1)/=0)error stop 'busy start'
 call voice_command('Missy do not stop run')
 if(.not.running.or.nh/=0)error stop 'negation changed active state'
 call voice_command('Computer stopwatch')
 if(.not.running.or.nh/=0)error stop 'prefix changed active state'
 call voice_command('Missy stop speaking')
 if(.not.running.or.trim(vc_reply)/='Speech stopped.')error stop 'speech stop changed active run'
 print '(a)','PASS R2 voice grammar, ABI bounds and stale-target controls'
end program voice_command_check
