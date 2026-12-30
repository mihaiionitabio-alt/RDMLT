! SPDX-License-Identifier: GPL-3.0-only
program catalogue_audio_check
 use, intrinsic :: iso_c_binding, only: c_int,c_ptr,c_associated
 use native_ui, only: native_event, native_set_audio, native_audio_flags, native_route, open_catalogue, &
   card_focus, catalog_page, scenario_key, page, action, voice_command, native_render, cyan, width
 use native_scenarios, only: p_scenario,scenario_count
 use native_model, only: running,preview_mode,cancel_preview
 use r2_framebuffer, only: fw,fh,pixels,render_scale
 use native_audio, only: cues_played,play_tone,say_calm
 implicit none
 integer(c_int)::route(16),bits
 integer::i,j,k,n
 logical::spoken
 do i=0,3
  bits=native_set_audio(1,iand(1,i))
  bits=native_set_audio(2,i/2)
  if(bits/=i)error stop 'audio setter'
  if(native_audio_flags()/=i)error stop 'audio getter'
  n=cues_played
  call play_tone('affirmative')
  if(cues_played/=n+iand(1,i))error stop 'tone gate'
  spoken=say_calm('Ready',0,.true.)
  if(spoken.neqv.btest(i,1))error stop 'speech gate'
 end do
 if(native_set_audio(3,0)/=-1)error stop 'invalid flag'
 if(native_set_audio(2,2)/=-1)error stop 'invalid value'
 if(native_audio_flags()/=3)error stop 'bad input changed audio'
 call action(94,0)
 call voice_command('Missy mute')
 if(native_audio_flags()/=0)error stop 'spoken mute + native button'
 call voice_command('Missy sound on')
 if(native_audio_flags()/=1)error stop 'spoken unmute'
 call action(93,0)
 if(native_audio_flags()/=0)error stop 'native sound button'
 call open_catalogue(0)
 call native_event(5,1280d0,800d0,0)
 call check_ring(1,2560,1600)
 call key(39)
 call check_ring(2,2560,1600)
 call native_event(5,1920d0,1080d0,0)
 call key(40)
 call check_ring(4,3840,2160)
 call key(37)
 call check_ring(3,3840,2160)
 call open_catalogue(0)
 do i=0,8
  if(catalog_page/=i.or.card_focus/=6*i+1)error stop 'page entry'
  call native_route(0,route)
  call key(37)
  if(card_focus/=6*i+1)error stop 'left boundary'
  if(scenario_key(9))error stop 'tab consumed'
  do j=6*i+1,min(6*i+6,scenario_count)
   call native_route(1,route)
   do k=6*i+1,j-1
    call key(39)
   end do
   if(card_focus/=j)error stop 'wrong focus'
   call key(merge(13,32,mod(j,2)==1))
   if(page/=7.or.p_scenario/=j)error stop 'case activation'
   call cancel_preview()
  end do
  call native_route(1,route)
  call key(40)
  if(card_focus/=6*i+3)error stop 'down'
  call key(38)
  if(card_focus/=6*i+1)error stop 'up'
  call key(34)
 end do
 call key(40)
 call key(39)
 if(card_focus/=51)error stop 'final boundary'
 call key(33)
 if(catalog_page/=7.or.card_focus/=43)error stop 'previous page'
 running=.true.;preview_mode=.false.
 call key(39)
 call key(13)
 call key(32)
 if(.not.running.or.page/=6.or.card_focus/=43)error stop 'busy card stopped or changed run'
 running=.false.
 catalog_page=9
 if(scenario_key(13))error stop 'invalid page accepted'
 print '(a)','PASS 51 cards, keyboard boundaries, route restoration, busy state, independent tone and speech gates'
contains
 subroutine check_ring(expected,xsize,ysize)
  integer,intent(in)::expected,xsize,ysize
  integer::idx,x,y,offset
  type(c_ptr)::ptr
  ptr=native_render()
  if(.not.c_associated(ptr).or.fw/=xsize.or.fh/=ysize)error stop 'framebuffer dimensions'
  do idx=1,6
   x=110+mod(idx-1,2)*((width-150)/2+30)
   y=208+((idx-1)/2)*142
   offset=(y*render_scale+1)*fw+x*render_scale+1
   if((pixels(offset)==cyan).neqv.(idx==expected))error stop 'focus ring on wrong card'
  end do
 end subroutine
 subroutine key(code)
  integer,intent(in)::code
  call native_event(4,0d0,0d0,code)
 end subroutine
end program
