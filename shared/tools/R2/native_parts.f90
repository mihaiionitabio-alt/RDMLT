! SPDX-License-Identifier: GPL-3.0-only
! Read-only component observatory. Histories sample the existing R2 circuit; Chai C++
! paths are reference explanations, not firmware executed by this simulation.
module native_parts
 use iso_c_binding
 use r2_framebuffer
 use native_anim, only: box,txt,num,seg,frame_rect,set_clip,tcol
 use native_circuit
 use native_schematic, only: detail_name,detail_role,detail_count,draw_part_symbol
 use native_theatre, only: draw_component_context
 implicit none
 integer,save::focus_channel=1
 integer,parameter::keep=300
 integer,save::detail_id=0,detail_metric(38)=0,detail_n(38)=0,detail_head(38)=0
 real(c_double),save::detail_time(keep,38)=0,detail_data(5,keep,38)=0,last_sample(38)=-1d9
 real(c_double),save::detail_yaw=.55d0,detail_pitch=-.42d0,detail_dist=300,part_boxes(4,4)=0,metric_box(4,5)=0
 logical,save::detail_paused=.false.,detail_context=.true.,detail_code=.false.
 integer(c_int32_t),parameter::ink=int(z'FFF3E0EA',c_int32_t),orange=int(z'FF649BFF',c_int32_t),cyan=int(z'FFDCDC60',c_int32_t),purple=int(z'FFC99ACB',c_int32_t),dark=int(z'FF140C12',c_int32_t)
contains
 subroutine part_values(id,v,has,names,units)
  integer,intent(in)::id
  real(c_double),intent(out)::v(5)
  logical,intent(out)::has(5)
  character(len=32),intent(out)::names(5)
  character(len=8),intent(out)::units(5)
  integer::ti
  integer,parameter::thermal(38)=[0,13,14,1,2,3,4,6,5,0,0,0,7,8,9,10,0,0,0,11,0,0,12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
  v=0;has=.false.;names=[character(len=32)::'Terminal voltage','Branch current','Model temperature','Auxiliary','Drive duty'];units=[character(len=8)::'V','mA','C','','%']
  if(id<1.or.id>38)return
  ti=thermal(id);if(ti>0)then
   v(3)=comp_t(ti);has(3)=.true.
  end if
  has(1)=.true.
  select case(id)
  case(1);v(1)=vt(1);names(1)='Supply output'
  case(2);v(1)=vt(1)-vt(2);names(1)='Fuse voltage drop';has(4)=.true.;v(4)=merge(1d0,0d0,fuse_blown);names(4)='Fuse open';units(4)='state'
  case(3);v(1)=vt(2);names(1)='Capacitor voltage'
  case(4);v(1)=vt(2)-vt(3)
  case(5);v(1)=vt(2)-vt(4)
  case(6);v(1)=vt(3)-vt(5)
  case(7);v(1)=vt(4)-vt(5)
  case(8);v(1)=tq(10);v(2)=1000*tq(9);has(2)=.true.;names(1)='TEC average voltage';names(2)='TEC average current'
  case(9);v(1)=vt(5);v(2)=1000*tq(21);has(2)=.true.;names(1)='Shunt voltage'
  case(10);v(1)=vt(7);names(1)='U4 amplifier output';has(4)=.true.;v(4)=vt(8);names(4)='Filtered ADC input';units(4)='V'
  case(11);v(1)=vt(10);has(3:4)=.true.;v(3)=tq(3);v(4)=tq(12);names(3)='Sensor-indicated temperature';names(4)='Block ADC code';units(4)='counts'
  case(12);v(1)=vt(12);has(3:4)=.true.;v(3)=tq(5);v(4)=tq(24);names(4)='Lid ADC code';units(4)='counts'
  case(13);v(1)=vt(2)-vt(13)
  case(14);v(1)=vt(13);v(2)=1000*vt(13)/8;has(2)=.true.;names(2)='Heater current (V/8 ohm)'
  case(15);v(1)=vt(2)-vt(16);v(2)=1000*tq(15);v(4)=tq(14);has(2)=.true.;has(4)=.true.;names(1)='Fan assembly voltage';names(4)='Fan speed';units(4)='rpm'
  case(16);v(1)=vt(16)
  case(17);has(1)=.false.;has(3:4)=.true.;v(3)=tq(3);v(4)=tq(12);names(3)='Block sensor temperature';names(4)='Block ADC code';units(4)='counts'
  case(18);v(1)=tq(27);v(2)=1000*tq(26);v(3)=tq(25);has(2:3)=.true.;names(1)='Zone 2 average voltage';names(2)='Zone 2 average current';names(3)='Zone 2 block temperature'
  case(19);has(1)=.false.;has(4)=.true.;v(4)=tq(18);names(4)='Interlock active';units(4)='state'
  case(20);v(1)=vo(7)-vo(6);v(2)=1000*(vo(1)-vo(7))/47;has(2)=.true.;names(1)='LED anode-cathode voltage';names(2)='LED branch current'
  case(21);v(1)=vo(1)-vo(7);v(2)=1000*v(1)/47;has(2)=.true.;names(1)='Series resistor drop'
  case(22);v(1)=vo(5);v(2)=1000*oq(1);has(2)=.true.;names(2)='Emitter sense current'
  case(23);v(1)=oq(12);v(2)=1000*oq(1);has(2)=.true.;names(1)='Collector-emitter voltage';names(2)='Emitter current'
  case(24);v(1)=oq(2);names(1)='R2 equivalent DAC output'
  case(25);v(1)=vo(3);names(1)='Amplifier output'
  case(26,28);has(1)=.false.;has(4)=.true.;v(4)=oq(7);names(4)='ADC FAM (path context)';units(4)='counts'
  case(27);has(1)=.false.;has(3:4)=.true.;v(3)=tq(6);v(4)=oq(8);names(3)='Tube liquid model';names(4)='Optical signal (context)';units(4)='a.u.'
  case(29);has(1)=.false.;has(2)=.true.;v(2)=oq(3);names(2)='Photodiode current';units(2)='nA'
  case(30);v(1)=oq(4);names(1)='TIA output'
  case(31,32);v(1)=vo(9)-vo(8);names(1)='Feedback terminal voltage'
  case(33);v(1)=oq(5);names(1)='Gain-stage output'
  case(34);v(1)=vo(11)
  case(35);v(1)=vo(10)-vo(11)
  case(36);v(1)=vo(12);names(1)='Anti-alias filter output'
  case(37);v(1)=oq(6);has(4)=.true.;v(4)=oq(7);names(1)='ADC input';names(4)='ADC FAM code';units(4)='counts'
  case(38);v(1)=vo(3)-vo(4);names(1)='Base resistor drop'
  end select
  select case(id)
  case(4:10,11,17,18);has(5)=.true.;v(5)=100*tq(8);if(id==18)v(5)=100*tq(28)
  case(12:14);has(5)=.true.;v(5)=100*tq(16);names(5)='Lid drive state'
  case(15,16);has(5)=.true.;v(5)=100*tr(6);names(5)='Fan switch state'
  end select
  if(.not.has(3))then
   has(3)=.true.;v(3)=tenv;names(3)='Enclosure ambient (context)';units(3)='C'
  end if
 end subroutine
 integer function firmware_group(id)result(g)
  integer,intent(in)::id
  g=0
  select case(id)
  case(4:11,17,18);g=1
  case(12:14);g=2
  case(15:16);g=3
  case(19);g=6
  case(20:25,38);g=4
  case(26:37);g=5
  end select
 end function
 function net_reading(id)result(line)
  integer,intent(in)::id
  character(len=96)::line
  ! One identifiable node relative to solver ground per component. Zero indicates
  ! an object with no corresponding electrical node in the MNA network.
  integer,parameter::node(38)=[1,2,2,3,4,3,4,3,5,7,10,12,13,13,16,16,11,0,0,7,7,5,6,2,3,0,0,0,8,9,9,9,10,11,10,12,13,4]
  character(len=8)::sheet
  logical::ready
  real(c_double)::value
  line='Node probe: unavailable (no mapped electrical node).'
  if(id<1.or.id>38)return
  if(node(id)==0)return
  if(id<=19)then
   ready=thermal_solved;value=vt(node(id));sheet='Thermal'
  else
   ready=optical_solved;value=vo(node(id));sheet='Optical'
  end if
  line=trim(sheet)//' N'//trim(num(real(node(id),c_double),0))//' to GND: unavailable'
  if(ready)line=trim(sheet)//' N'//trim(num(real(node(id),c_double),0))//' to GND: '//trim(num(value,3))//' V (simulated)'
 end function
 subroutine zone_profile(x,y,w)
  real(c_double),intent(in)::x,y,w
  integer::i
  real(c_double)::a,b,f,temp
  call txt('Derived 1D zone profile / inverse distance squared',x,y,cyan)
  if(.not.thermal_solved)then
   call txt('Zone indications unavailable.',x,y+24,purple);return
  end if
  ! Only interpolate along the two thermistor symbols in the 8-tube schematic:
  ! between wells 2/3 and 6/7. No independent transverse sensor coordinates exist.
  a=t_of_adc(tq(12));b=t_of_adc(tq(30))
  do i=0,63
   f=i/63d0
   temp=((1-f)**2*a+f**2*b)/((1-f)**2+f**2)
   call box(x+i*w/64d0,y+25,w/64d0+.1d0,8d0,tcol(temp))
  end do
  call txt('NTC1 '//trim(num(a,1))//' C',x,y+34,ink)
  call txt('Zone 2 '//trim(num(b,1))//' C',x+w-130,y+34,ink)
 end subroutine
 subroutine part_open(id)
  integer,intent(in)::id
  logical::has(5)
  real(c_double)::v(5)
  character(len=32)::names(5)
  character(len=8)::units(5)
  integer::i
  if(detail_id/=id)then
   detail_id=id;detail_yaw=.55d0;detail_pitch=-.42d0;detail_dist=300
  end if
  call part_values(id,v,has,names,units)
  if(detail_metric(id)==0)then
   do i=1,5
    if(has(i))then
     detail_metric(id)=i;exit
    end if
   end do
   if(id==15)detail_metric(id)=4
   if(id==8.or.id==11.or.id==12.or.id==18)detail_metric(id)=3
   if(id==20.or.id==29)detail_metric(id)=2
  end if
 end subroutine
 subroutine part_capture(id,t)
  integer,intent(in)::id
  real(c_double),intent(in)::t
  real(c_double)::v(5)
  logical::has(5)
  character(len=32)::names(5)
  character(len=8)::units(5)
  integer::j
  if(detail_paused.or.t-last_sample(id)<.2d0-1d-9)return
  call part_values(id,v,has,names,units);j=1+mod(detail_head(id),keep)
  detail_time(j,id)=t;detail_data(:,j,id)=v;detail_head(id)=j;detail_n(id)=min(keep,detail_n(id)+1);last_sample(id)=t
 end subroutine
 subroutine part_clear()
  if(detail_id<1)return
  detail_n(detail_id)=0;detail_head(detail_id)=0;last_sample(detail_id)=-1d9
 end subroutine
 subroutine part_reset_camera()
  detail_yaw=.55d0;detail_pitch=-.42d0;detail_dist=300
 end subroutine
 subroutine wrap_line(s,x,y,maxchars,c)
  character(len=*),intent(in)::s
  real(c_double),intent(in)::x,y
  integer,intent(in)::maxchars
  integer(c_int32_t),intent(in)::c
  integer::a,b,k,row
  a=1;row=0
  do while(a<=len_trim(s))
   b=min(len_trim(s),a+maxchars-1)
   if(b<len_trim(s))then
    do k=b,a+1,-1
     if(s(k:k)==' ')then
      b=k;exit
     end if
    end do
   end if
   call txt(s(a:b),x,y+22*row,c);a=b+1;row=row+1
  end do
 end subroutine
 subroutine draw_component_window(id,x,y,w,h,t)
  integer,intent(in)::id
  real(c_double),intent(in)::x,y,w,h,t
  real(c_double)::top,bottom,v(5),rx,ry,rw,rh
  logical::has(5)
  character(len=32)::names(5)
  character(len=8)::units(5)
  integer::k,row,n
  call part_open(id);call part_capture(id,t);call part_values(id,v,has,names,units)
  top=min(400d0,.44d0*h);bottom=h-top-95
  part_boxes(:,1)=[x,y,.47d0*w,top];part_boxes(:,2)=[x+.50d0*w,y,.50d0*w,top]
  part_boxes(:,3)=[x,y+top+20,.57d0*w,bottom];part_boxes(:,4)=[x+.60d0*w,y+top+20,.40d0*w,bottom]
  call box(x,y,w,h,dark)
  if(detail_context)then
   call draw_component_context(id,x,y,.47d0*w,top,t,detail_yaw,detail_pitch,detail_dist,tq(14),tq(2),(vo(1)-vo(7))/47d0,oq,focus_channel)
  else
   call draw_part_symbol(id,x,y,.47d0*w,top)
  end if
  call frame_rect(x,y,.47d0*w,top,purple,1d0)
  rx=part_boxes(1,2);ry=y;rw=part_boxes(3,2)
  call wrap_line(trim(detail_role(id)),rx,ry+8,max(30,int(rw/7)),purple)
  call txt('SIMULATED COMPONENT READINGS',rx,ry+65,cyan)
  row=0
  do k=1,5
   if(.not.has(k))cycle
   call txt(trim(names(k)),rx,ry+100+row*36,ink)
   call txt(trim(num(v(k),merge(0,3,trim(units(k))=='counts'.or.trim(units(k))=='rpm')))//' '//trim(units(k)),rx+rw*.70d0,ry+100+row*36,orange)
   row=row+1
  end do
  call txt(trim(net_reading(id)),rx,ry+top-80,purple)
  if(any(id==[8,11,18]))then
   call zone_profile(rx,ry+top-58,min(rw-12,450d0))
  else if(id>=20)then
   if(optical_solved)then
    if(focus_channel==1)then
     call txt('FAM / simulated ADC: '//trim(num(optical_count(),0))//' counts',rx,ry+top-44,cyan)
    else
     call txt('YY / derived leakage channel: '//trim(num(optical_count(),0))//' counts',rx,ry+top-44,cyan)
    end if
   else
    call txt('Channel ADC unavailable.',rx,ry+top-44,purple)
   end if
  end if
  rx=part_boxes(1,3);ry=part_boxes(2,3);rw=part_boxes(3,3);rh=part_boxes(4,3)
  call frame_rect(rx,ry,rw,rh,purple,1d0)
  call txt('TIME HISTORY / '//trim(names(detail_metric(id)))//' ['//trim(units(detail_metric(id)))//']',rx+10,ry+9,cyan)
  n=count(has);row=0;metric_box=0
  do k=1,5
   if(.not.has(k))cycle
   metric_box(:,k)=[rx+10+row*(rw-20)/n,ry+34,(rw-20)/n-8,30d0];row=row+1
  end do
  call draw_history(id,rx+70,ry+92,rw-98,rh-146)
  call txt('Seconds observed in this window; no SPC control limits.',rx+12,ry+rh-27,purple)
  call draw_firmware(id,part_boxes(:,4),t)
 end subroutine
 real(c_double) function optical_count()
  optical_count=oq(merge(7,10,focus_channel==1))
 end function
 subroutine draw_history(id,x,y,w,h)
  integer,intent(in)::id
  real(c_double),intent(in)::x,y,w,h
  real(c_double)::lo,hi,t0,t1,xx,yy,px,py,pad
  integer::n,k,j,prev,m,start
  n=detail_n(id);m=detail_metric(id)
  call frame_rect(x,y,w,h,purple,1d0)
  if(n<2)then
   call txt('Collecting observed samples...',x+15,y+30,purple);return
  end if
  start=1+mod(detail_head(id)-n+keep,keep);t0=detail_time(start,id);t1=detail_time(detail_head(id),id)
  lo=minval(detail_data(m,:n,id));hi=maxval(detail_data(m,:n,id));pad=max(1d-6,max(.03d0*max(abs(lo),abs(hi)),.08d0*(hi-lo)))
  lo=lo-pad;hi=hi+pad
  do k=0,4
   yy=y+h-real(k,c_double)*h/4
   call seg(x,yy,x+w,yy,purple,1d0)
   call txt(trim(num(lo+(hi-lo)*k/4,merge(6,2,hi-lo<.01d0))),x-62,yy-7,ink)
  end do
  call txt('0',x,y+h+10,ink);call txt(trim(num(t1-t0,1))//' s',x+w-70,y+h+10,ink)
  prev=0
  do k=1,n
   j=1+mod(start+k-2,keep);xx=x+w*(detail_time(j,id)-t0)/max(.2d0,t1-t0);yy=y+h-h*(detail_data(m,j,id)-lo)/(hi-lo)
   if(prev>0)then
    if(detail_time(j,id)-detail_time(prev,id)<1d0.and.int(detail_time(j,id)/60)==int(detail_time(prev,id)/60))call seg(px,py,xx,yy,orange,2d0)
   end if
   px=xx;py=yy;prev=j
  end do
 end subroutine
 subroutine draw_firmware(id,b,t)
  integer,intent(in)::id
  real(c_double),intent(in)::b(4),t
  real(c_double)::x,y,w,h,yy
  character(len=100)::steps(4),src,code(4),note
  integer::g,i,active
  g=firmware_group(id);x=b(1);y=b(2);w=b(3);h=b(4)
  call frame_rect(x,y,w,h,purple,1d0)
  call firmware_text(g,steps,src,code,note)
  call txt('MISSY CONTROL CODE / SLOWED FLOW',x+10,y+9,cyan)
  active=1+mod(int(t*2),4)
  if(detail_code)then
   do i=1,4
    call wrap_line(trim(code(i)),x+12,y+40+(i-1)*min(52d0,max(32d0,(h-170)/4)),max(25,int((w-24)/7)),merge(orange,ink,i==active))
   end do
  else
   do i=1,4
    yy=y+40+(i-1)*42
    if(i==active)call box(x+10,yy-3,w-20,34d0,rgba(65,40,65,255))
    call txt(trim(steps(i)),x+20,yy+3,merge(orange,ink,i==active))
    if(i<4)call seg(x+w/2,yy+30,x+w/2,yy+38,cyan,2d0)
   end do
  end if
  call wrap_line(trim(src),x+12,y+h-115,max(25,int((w-24)/7)),cyan)
  call wrap_line(trim(note),x+12,y+h-65,max(25,int((w-24)/7)),purple)
 end subroutine
 subroutine firmware_text(g,steps,src,code,note)
  integer,intent(in)::g
  character(len=100),intent(out)::steps(4),src,code(4),note
  select case(g)
  case(1)
   steps=[character(len=100)::'Thermistor voltage -> ADC temperature','Phase gains and measured rate -> signed duty','PWM chooses H-bridge conduction path','Peltier current -> thermal feedback']
   src='native_circuit.f90 / step_thermal: scheduled PID, bridge and temperature update'
   code=[character(len=100)::'tmeas=t_of_adc(4095*nv(xt_prev,11)/3.3d0)','call schedule(tm,tset,phase)','call block_command(1,phase,tset,tmeas,interlock,u)','if(u>0.and.ph<u)then']
   note='The highlighted sequence explains the running MISSY controller model at reduced speed.'
  case(2)
   steps=[character(len=100)::'Lid temperature -> lid error','PI updates heater demand','Slow PWM switches Q5','Heater power -> lid temperature']
   src='native_circuit.f90 / step_thermal: lid PI, q(5) and 8-ohm heater'
   code=[character(len=100)::'dl=lidset-tl','lidint=max(0d0,min(1d0,lidint+dl*dt*.02d0))','q(5)=.not.lidopen.and.mod(tm*5,1d0)<max(0d0,min(1d0,.08d0*dl+lidint))','call st_r(13,0,8d0)']
   note='Lid drive follows the MISSY interlock and heater model.'
  case(3)
   steps=[character(len=100)::'Fan-stall scenario / driver state','q(6) controls the low-side switch','Motor winding and back EMF are solved','RPM, current and winding heat update']
   src='native_circuit.f90 / step_thermal: q(6), motor branch and tq(14:15)'
   code=[character(len=100)::'q(6)=.not.(lock.and.tm>onset+3)','call st_r(16,0,merge(ron,roff,q(6)))','call st_v(6,15,16,ke*om)','tq(15)=im']
   note='Fan switch state is shown explicitly. Rotor motion is slowed; plotted RPM is unchanged.'
  case(4)
   steps=[character(len=100)::'MISSY drive setpoint vset','DAC -> feedback amplifier -> Q1','Emitter resistor closes the current loop','LED branch produces excitation light']
   src='native_circuit.f90 / step_optical: DAC, NPN, Re and LED branch'
   code=[character(len=100)::'call st_v(2,2,0,vset)','call st_opamp(3,3,2,5,2d3,4.8d0,x)','call st_r(5,0,10d0)','oq(1)=x(5)/10']
   note='The readout separates LED branch current from emitter-sense current.'
  case(5)
   steps=[character(len=100)::'Optical signal -> photodiode current','TIA feedback -> gain -> RC filter','ADC input is scaled and clipped','FAM and YY model readings update']
   src='native_circuit.f90 / step_optical: photodiode, TIA and ADC conversion'
   code=[character(len=100)::'call st_i(8,0,iph)','call st_r(9,8,1d7)','codev=max(0d0,x(13))/3.3d0*4095+auto','oq(7)=nint(codev)']
   note='Passive filters and tube views use explicitly labelled surrounding-path measurements.'
  case(6)
   steps=[character(len=100)::'Lid, heat-sink and fuse states','Safety interlock is evaluated','Interlock forces bridge demand to zero','Heating output is inhibited']
   src='native_circuit.f90 / step_thermal: interlock, u and bridge switches'
   code=[character(len=100)::'interlock=ts>60.or.lidopen.or.tq(18)>.5d0.and.ts>45.or.fuse_blown','if(interlock)u=0','q=.false.','tq(18)=merge(1d0,0d0,interlock)']
   note='The detail window reads the same interlock state as the MISSY schematic.'
  case default
   steps=[character(len=100)::'MISSY supply / passive component stamps','Modified nodal solution','Capacitor and load states update','Component voltage and thermal readings']
   src='native_circuit.f90 / step_thermal: st_v, st_cap and solve'
   code=[character(len=100)::'call st_v(1,1,0,12d0)','call st_cap(2,0,470d-6,xt_prev(2))','call solve(ok)','x=xa(1:22)']
   note='The passive component response follows the solved MISSY electrical network.'
  end select
 end subroutine
end module native_parts
