! SPDX-License-Identifier: GPL-3.0-only
module therapy_io
 use therapy_model
 use profile_codec, only: profile_string,profile_number,profile_decimal
 use package_digest, only: sha256_hex
 use sensor_tables, only: write_sensor_table
 use run_sidecars
 use optical_qc, optical_add=>add, optical_number=>json_number
 use native_io,only:work,used,add,newline,set_name,put_byte,output_size,output,cap,max_output,zip_text,zip_entry,zip_directory,skip_space,json_number
 implicit none
 ! The export owns the single-threaded native_io scratch buffer and its error state.
 logical,private,save::measurement_failed=.false.
contains
 subroutine therapy_profile_load(s,n)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  type(therapy_profile)::p
  integer::i,j,k,ntubes,nchannels,ncross,nmatrix,ncodes
  real(c_double)::arr(49),matrix_values(49)
  real(c_double)::v
  logical::ok,integral
  character(len=32)::key,fmt
  character(len=24)::gene
  character(len=2000)::seen
  if(active)then
   tmessage='Stop the virtual run before changing its configuration.';return
  end if
  p=therapy_profile();ncodes=0;i=1;seen='';fmt='';ntubes=0;nchannels=0;ncross=0;nmatrix=0;tmessage='Invalid therapy profile. Existing settings retained.'
  call skip_space(s,n,i);if(i>n)return
  if(s(i:i)/='{')return
  i=i+1
  do
   call skip_space(s,n,i);call profile_string(s,n,i,key,ok);if(.not.ok)return
   if(index(seen,'|'//trim(key)//'|')>0)return
   seen=trim(seen)//'|'//trim(key)//'|'
   call skip_space(s,n,i);if(i>n)return
   if(s(i:i)/=':')return
   i=i+1;call skip_space(s,n,i);if(i>n)return
   select case(trim(key))
   case('format')
    call skip_space(s,n,i);call profile_string(s,n,i,fmt,ok);if(.not.ok)return
   case('target')
    call skip_space(s,n,i);call profile_string(s,n,i,gene,ok);if(.not.ok)return
    p%genes(1)=gene
   case('patientCodes')
    if(s(i:i)/='[')return
    i=i+1;k=0;p%scodes=''
    do
     call skip_space(s,n,i);call profile_string(s,n,i,gene,ok);if(.not.ok.or.k==12)return
     k=k+1;p%scodes(k)=gene
     call skip_space(s,n,i);if(i>n)return
     if(s(i:i)==']')exit
     if(s(i:i)/=',')return
     i=i+1
    end do
    ncodes=k;i=i+1
   case('crosstalkChannels')
    if(s(i:i)/='[')return
    i=i+1;k=0;p%cross_channels=''
    do
     call skip_space(s,n,i);call profile_string(s,n,i,gene,ok);if(.not.ok.or.k==tg.or.len_trim(gene)>8)return
     k=k+1;p%cross_channels(k)=upper(gene)
     call skip_space(s,n,i);if(i>n)return
     if(s(i:i)==']')exit
     if(s(i:i)/=',')return
     i=i+1
    end do
    ncross=k;i=i+1
   case('channels')
    if(s(i:i)/='[')return
    i=i+1;k=0
    do
     call skip_space(s,n,i);call profile_string(s,n,i,gene,ok);if(.not.ok.or.k==7)return
     if(len_trim(gene)>8)return
     k=k+1;p%channels(k)=gene(:8)
     call skip_space(s,n,i);if(i>n)return
     if(s(i:i)==']')exit
     if(s(i:i)/=',')return
     i=i+1
    end do
    nchannels=k;i=i+1
   case('tubes','oligoStockUM','oligoFinalUM','crosstalkMatrix')
    if(s(i:i)/='[')return
    i=i+1;k=0;arr=0
    do
     call skip_space(s,n,i)
     call profile_number(s,n,i,v,ok,integral);if(.not.ok.or.k==49)return
     if(key=='tubes'.and..not.integral)return
     k=k+1;arr(k)=v
     call skip_space(s,n,i);if(i>n)return
     if(s(i:i)==']')exit
     if(s(i:i)/=',')return
     i=i+1
    end do
    i=i+1
    select case(trim(key))
    case('crosstalkMatrix')
     nmatrix=k;matrix_values=arr
     ! Defer shape validation until all named channels have been read.
    case('tubes')
     if(k>7.or.any(abs(arr(1:k)-anint(arr(1:k)))>0).or.any(arr(1:k)<1).or.any(arr(1:k)>7))return
     ntubes=k;p%tube(1:k)=nint(arr(1:k))
    case('oligoStockUM')
     if(k/=21)return
     p%oligo_stock=reshape(arr(:21),[3,7])
    case('oligoFinalUM')
     if(k/=21)return
     p%oligo_final=reshape(arr(:21),[3,7])
    end select
   case('referenceGenes')
    if(s(i:i)/='[')return
    i=i+1;p%nref=0;p%genes(2:7)=''
    do
     call skip_space(s,n,i);call profile_string(s,n,i,gene,ok);if(.not.ok.or.p%nref==6)return
     p%nref=p%nref+1;p%genes(p%nref+1)=gene
     call skip_space(s,n,i);if(i>n)return
     if(s(i:i)==']')exit
     if(s(i:i)/=',')return
     i=i+1
    end do
    i=i+1
   case default
    call profile_number(s,n,i,v,ok,integral);if(.not.ok)return
    if(abs(v)>2147483646d0)return
    select case(trim(key))
    case('catalog');if(.not.integral)return
     p%catalog=nint(v)
    case('mode');if(.not.integral)return
     p%mode=nint(v)
    case('samples');if(.not.integral)return
     p%samples=nint(v)
    case('extractions');if(.not.integral)return
     p%extracts=nint(v)
    case('replicates');if(.not.integral)return
     p%reps=nint(v)
    case('cycles');if(.not.integral)return
     p%cycles=nint(v)
    case('runs');if(.not.integral)return
     p%batches=nint(v)
    case('seed');if(.not.integral)return
     p%seed=nint(v)
    case('crosstalkEnabled');if(.not.integral)return
     p%cross_enabled=nint(v)
    case('fault');if(.not.integral)return
     p%fault=nint(v)
    case('minReplicates');if(.not.integral)return
     p%minrep=nint(v)
    case('ntc');if(.not.integral)return
     p%controls(1)=nint(v)
    case('blank');if(.not.integral)return
     p%controls(2)=nint(v)
    case('positive');if(.not.integral)return
     p%controls(3)=nint(v)
    case('noRT');if(.not.integral)return
     p%controls(4)=nint(v)
    case('targetCq');p%targetcq=v
    case('referenceCq');p%refcq=v
    case('efficiency');p%efficiency=v
    case('threshold');p%threshold=v
    case('rtYield');p%rt_yield=v
    case('replicateSD');p%rep_sd=v
    case('cycleMilliseconds');p%speed=v
    case('copyCalibration');p%copyfactor=v
    case('stdSlope');p%std_m=v
    case('stdInterceptCq');p%std_b=v
    case('gDNAngPerReaction');p%dna_ng=v
    case('plateFormat');if(.not.integral)return
     p%plate=nint(v)
    case('multiplexPenalty');p%plex_shift=v
    case('reactionVolumeUL');p%rx_volume=v
    case('templateVolumeUL');p%template_ul=v
    case('masterMixStockX');p%mix_stock_x=v
    case('excessPercent');p%excess_pct=v
    case('deadVolumeUL');p%dead_ul=v
    ! r17: the thermal cycling protocol
    case('rtTemperatureC');p%rt_c=v
    case('rtHoldSeconds');p%rt_s=v
    case('activationTemperatureC');p%act_c=v
    case('activationHoldSeconds');p%act_s=v
    case('denatureTemperatureC');p%den_c=v
    case('denatureHoldSeconds');p%den_s=v
    case('annealTemperatureC');p%ann_c=v
    case('annealHoldSeconds');p%ann_s=v
    case('rampCPerSecond');p%ramp_c_s=v
    case('lidTemperatureC');p%lid_c=v
    case default;return
    end select
   end select
   call skip_space(s,n,i);if(i>n)return
   if(s(i:i)=='}')exit
   if(s(i:i)/=',')return
   i=i+1
  end do
  i=i+1;call skip_space(s,n,i);if(i<=n)return
  if((ncross==0).neqv.(nmatrix==0))return
  if(ncross>0)then
   if(nmatrix/=ncross*ncross)return
   do j=1,ncross
    do k=1,ncross
     p%cross_matrix(j,k)=matrix_values((j-1)*ncross+k)
    end do
   end do
  end if
  if(ncodes>p%samples)return
  if(ntubes>0.and.ntubes/=p%nref+1)return
  if(nchannels>0.and.nchannels/=p%nref+1)return
  if(fmt/='catrina-prame-profile/1')return
  if(.not.profile_ok(p))return
  tp=p;tmessage='Research profile validated in Fortran. No run generated by importing settings.'
 end subroutine
 subroutine therapy_write_profile(p)
  type(therapy_profile),intent(in)::p
  integer::i,j
  used=0;call add('{"format":"catrina-prame-profile/1","catalog":'//trim(integer_text(p%catalog)))
  call add(',"mode":'//trim(integer_text(p%mode))//',"target":"'//trim(p%genes(1))//'","referenceGenes":[')
  do i=2,p%nref+1
   call add('"'//trim(p%genes(i))//'"');if(i<p%nref+1)call add(',')
  end do
  call add('],"samples":'//trim(integer_text(p%samples))//',"extractions":'//trim(integer_text(p%extracts)))
  call add(',"replicates":'//trim(integer_text(p%reps))//',"cycles":'//trim(integer_text(p%cycles)))
  call add(',"runs":'//trim(integer_text(p%batches))//',"seed":'//trim(integer_text(p%seed)))
  call add(',"fault":'//trim(integer_text(p%fault))//',"minReplicates":'//trim(integer_text(p%minrep)))
  call add(',"ntc":'//trim(integer_text(p%controls(1)))//',"blank":'//trim(integer_text(p%controls(2))))
  call add(',"positive":'//trim(integer_text(p%controls(3)))//',"noRT":'//trim(integer_text(p%controls(4))))
  call add(',"targetCq":'//trim(profile_decimal(p%targetcq))//',"referenceCq":'//trim(profile_decimal(p%refcq)))
  call add(',"efficiency":'//trim(profile_decimal(p%efficiency))//',"threshold":'//trim(profile_decimal(p%threshold)))
  call add(',"rtYield":'//trim(profile_decimal(p%rt_yield))//',"replicateSD":'//trim(profile_decimal(p%rep_sd)))
  call add(',"cycleMilliseconds":'//trim(profile_decimal(p%speed))//',"copyCalibration":'//trim(profile_decimal(p%copyfactor)))
  call add(',"stdSlope":'//trim(profile_decimal(p%std_m))//',"stdInterceptCq":'//trim(profile_decimal(p%std_b))//',"gDNAngPerReaction":'//trim(profile_decimal(p%dna_ng))//',"plateFormat":'//trim(integer_text(p%plate)))
  call add(',"channels":[')
  do i=1,p%nref+1
   call add('"'//trim(p%channels(i))//'"');if(i<p%nref+1)call add(',')
  end do
  call add('],"tubes":[')
  do i=1,p%nref+1
   call add(trim(integer_text(p%tube(i))));if(i<p%nref+1)call add(',')
  end do
  call add(']')
  if(cross_n(p)>0)then
   call add(',"crosstalkEnabled":'//trim(integer_text(p%cross_enabled))//',"crosstalkChannels":[')
   do i=1,cross_n(p)
    if(i>1)call add(',')
    call add('"'//trim(p%cross_channels(i))//'"')
   end do
   call add('],"crosstalkMatrix":[')
   do i=1,cross_n(p)
    do j=1,cross_n(p)
     if(i>1.or.j>1)call add(',')
     call add(trim(profile_decimal(p%cross_matrix(i,j))))
    end do
   end do
   call add(']')
  end if
  call add(',"multiplexPenalty":'//trim(profile_decimal(p%plex_shift)))
  call add(',"reactionVolumeUL":'//trim(profile_decimal(p%rx_volume))//',"templateVolumeUL":'//trim(profile_decimal(p%template_ul)))
  call add(',"masterMixStockX":'//trim(profile_decimal(p%mix_stock_x))//',"excessPercent":'//trim(profile_decimal(p%excess_pct)))
  call add(',"deadVolumeUL":'//trim(profile_decimal(p%dead_ul))//',"oligoStockUM":[')
  do i=1,7
   do j=1,3
    call add(trim(profile_decimal(p%oligo_stock(j,i))));if(i/=7.or.j/=3)call add(',')
   end do
  end do
  call add('],"oligoFinalUM":[')
  do i=1,7
   do j=1,3
    call add(trim(profile_decimal(p%oligo_final(j,i))));if(i/=7.or.j/=3)call add(',')
   end do
  end do
  call add('],"rtTemperatureC":'//trim(profile_decimal(p%rt_c))//',"rtHoldSeconds":'//trim(profile_decimal(p%rt_s)))
  call add(',"activationTemperatureC":'//trim(profile_decimal(p%act_c))//',"activationHoldSeconds":'//trim(profile_decimal(p%act_s)))
  call add(',"denatureTemperatureC":'//trim(profile_decimal(p%den_c))//',"denatureHoldSeconds":'//trim(profile_decimal(p%den_s)))
  call add(',"annealTemperatureC":'//trim(profile_decimal(p%ann_c))//',"annealHoldSeconds":'//trim(profile_decimal(p%ann_s)))
  call add(',"rampCPerSecond":'//trim(profile_decimal(p%ramp_c_s))//',"lidTemperatureC":'//trim(profile_decimal(p%lid_c)))
  call add(',"patientCodes":[')
  do i=1,min(12,p%samples)
   call add('"'//trim(p%scodes(i))//'"');if(i<min(12,p%samples))call add(',')
  end do
  call add(']}')
 end subroutine
 subroutine therapy_profile_export()
  integer::i
  call therapy_write_profile(tp);output_size=0
  do i=1,used
   call put_byte(iachar(work(i:i)))
  end do
  call set_name('MISSY_CATRINA_PRAME_research_profile.json')
 end subroutine
 subroutine reaction_recipe_export(p)
  type(therapy_profile),intent(in)::p
  real(c_double)::v(24),mult
  integer::rank,t,n,g,j,i
  logical::ok
  character(len=12),parameter::kind(3)=[character(len=12)::'forward','reverse','probe']
  used=0;output_size=0
  call add('tube,component,per_reaction_uL,common_mix_total_uL,reactions,excess_percent,extra_common_mix_dead_uL');call newline()
  do rank=1,tube_count(p)
   t=tube_id(p,rank);call reaction_recipe(p,t,v,n,mult,ok)
   if(.not.ok)then
    tmessage='Calculator: negative water volume. Reduce inputs or increase reaction volume; no recipe exported.';return
   end if
   call recipe_row(t,'water',v(1),v(1)*mult,n,p)
   call recipe_row(t,'master_mix',v(2),v(2)*mult,n,p)
   do g=1,p%nref+1
    if(p%tube(g)/=t)cycle
    do j=1,3
     call recipe_row(t,trim(p%genes(g))//'_'//trim(kind(j)),v(2+3*(g-1)+j),v(2+3*(g-1)+j)*mult,n,p)
    end do
   end do
   call recipe_row(t,'template_or_control_ADD_SEPARATELY',v(24),0d0,n,p)
   call recipe_row(t,'NTC_water_ADD_SEPARATELY',v(24),v(24)*p%controls(1)*p%batches,n,p)
  end do
  do i=1,used
   call put_byte(iachar(work(i:i)))
  end do
  call set_name('MISSY_CATRINA_reaction_calculator.csv')
 end subroutine
 subroutine recipe_row(t,name,one,total,n,p)
  integer,intent(in)::t,n
  character(len=*),intent(in)::name
  real(c_double),intent(in)::one,total
  type(therapy_profile),intent(in)::p
  call add('W'//trim(integer_text(t))//','//trim(name)//','//trim(real_text(one,6))//','//trim(real_text(total,6))//','// &
   trim(integer_text(n))//','//trim(real_text(p%excess_pct,3))//','//trim(real_text(p%dead_ul,3)));call newline()
 end subroutine
 function xe(s) result(o)
  character(len=*),intent(in)::s
  character(len=2048)::o
  integer::i,k
  o='';k=0
  do i=1,len_trim(s)
   select case(s(i:i))
   case('&');o(k+1:k+5)='&amp;';k=k+5
   case('<');o(k+1:k+4)='&lt;';k=k+4
   case('>');o(k+1:k+4)='&gt;';k=k+4
   case('"');o(k+1:k+6)='&quot;';k=k+6
   case default;k=k+1;o(k:k)=s(i:i)
   end select
  end do
 end function
 subroutine protocol_step(n,title,celsius,seconds,ramp,measure)
  integer,intent(inout)::n
  character(len=*),intent(in)::title
  real(c_double),intent(in)::celsius,seconds,ramp
  logical,intent(in)::measure
  if(seconds<=0)return
  n=n+1
  call add('<step><nr>'//trim(integer_text(n))//'</nr><description>'//title//'</description><temperature><temperature>'// &
   trim(real_text(celsius,6))//'</temperature><duration>'//trim(integer_text(nint(seconds)))//'</duration>')
  if(measure)call add('<measure>real time</measure>')
  call add('<ramp>'//trim(real_text(ramp,6))//'</ramp></temperature></step>')
 end subroutine
 function iso_now() result(s)
  ! Wall-clock ISO 8601 time with UTC offset (browser playback time, not instrument time).
  character(len=29)::s
  integer::v(8),off
  character(len=1)::sg
  call date_and_time(values=v)
  s=''
  if(v(1)<1970)return
  off=v(4);sg='+';if(off<0)sg='-'
  off=abs(off)
  s=trim(integer_text(v(1)))//'-'//d2(v(2))//'-'//d2(v(3))//'T'//d2(v(5))//':'//d2(v(6))//':'//d2(v(7))//'.'// &
   d3(v(8))//sg//d2(off/60)//':'//d2(mod(off,60))
 contains
  function d2(i) result(t)
   integer,intent(in)::i
   character(len=2)::t
   t=achar(48+mod(i/10,10))//achar(48+mod(i,10))
  end function
  function d3(i) result(t)
   integer,intent(in)::i
   character(len=3)::t
   t=achar(48+mod(i/100,10))//achar(48+mod(i/10,10))//achar(48+mod(i,10))
  end function
 end function
 function json_label(value) result(out)
  character(len=*),intent(in)::value
  character(len=:),allocatable::out
  integer::i
  out='"'
  do i=1,len_trim(value)
   if(value(i:i)=='"'.or.value(i:i)==achar(92))out=out//achar(92)
   out=out//value(i:i)
  end do
  out=out//'"'
 end function
 function measurement_text(v) result(s)
  real(c_double),intent(in)::v
  character(len=346)::s
  character(len=32)::scientific
  integer::i,pos,power
  scientific=profile_decimal(abs(v))
  if(scientific=='null')then
   measurement_failed=.true.;s='';return
  end if
  scientific=adjustl(scientific);pos=index(scientific,'E')
  ! The native measurement grammar limits explicit exponents to +/-30. Retain
  ! very small accepted fixed-point inputs in a round-trippable fixed notation.
  if(pos>0.and.abs(v)<1d-30.and.abs(v)>0d0)then
   power=0
   do i=pos+2,len_trim(scientific)
    power=power*10+iachar(scientific(i:i))-48
   end do
   s='0.'//repeat('0',power-1)//scientific(1:1)//scientific(3:pos-1)
  else
   s=scientific
  end if
  if(v<0d0)s='-'//trim(s)
 end function
 subroutine therapy_write_rdml(r,paired_note)
  type(therapy_run),intent(in)::r
  character(len=*),intent(in),optional::paired_note
  integer::w,k,j,ng,nstep,loopback
  character(len=24)::genes(tm)
  character(len=3)::types(tm)
  character(len=4)::role
  logical::found,with_program
  with_program=r%virtual==1.and..not.present(paired_note)
  measurement_failed=.false.
  used=0;genes='';ng=0
  if(r%nm<1.or.r%nm>tm)then
   measurement_failed=.true.;call stop_measurement_export();return
  end if
  ! Validate the whole role dictionary before emitting the first XML byte.
  do w=1,r%nm
   if(r%virtual==1)then
    role=merge('toi','ref',r%target(w)==r%p%genes(1))
   else
    role=r%source_type(w)
   end if
   if(len_trim(r%target(w))==0.or.(role/='toi'.and.role/='ref'))measurement_failed=.true.
   found=.false.
   do j=1,ng
    if(genes(j)/=r%target(w))cycle
    found=.true.
    if(types(j)/=role)measurement_failed=.true.
    exit
   end do
   if(.not.found)then
    ng=ng+1;genes(ng)=r%target(w);types(ng)=role(1:3)
   end if
   if(measurement_failed)then
    call stop_measurement_export()
    tmessage='Export stopped. Reimport and resolve missing or conflicting target roles.'
    return
   end if
  end do
  call add('<?xml version="1.0" encoding="UTF-8"?><rdml xmlns="http://www.rdml.org" version="1.3">')
  call add('<id><publisher>MISSY CATRINA PRAME research preview</publisher><serialNumber>THERAPY-'//trim(integer_text(r%serial))//'</serialNumber></id>')
  call add('<dye id="signal"><description>Recorded fluorescence; normalized measurement-list layout</description></dye>')
  do w=1,r%nm
   role='unkn';if(r%role(w)==1)role='ntc'
   if(r%role(w)==2)role='nac'
   if(r%role(w)==3)role='pos'
   if(r%role(w)==4)role='nrt'
   found=.false.
   do k=1,w-1
    if(r%sample(k)==r%sample(w).and.r%role(k)==r%role(w))found=.true.
   end do
   if(.not.found)call add('<sample id="R'//trim(integer_text(r%role(w)))//'_'//trim(xe(r%sample(w)))// &
    '"><description>'//trim(xe(r%sample(w)))//'</description><type>'//trim(role)//'</type></sample>')
  end do
  do j=1,ng
   call add('<target id="'//trim(xe(genes(j)))//'"><type>')
   call add(types(j))
   call add('</type><dyeId id="signal"/></target>')
  end do
  ! r17: RDML 1.3 places thermalCyclingConditions after target and before experiment.
  ! The protocol is documentation of what the run represents; the synthetic kinetics do
  ! not read it. Durations are seconds.
  if(with_program)then
  call add('<thermalCyclingConditions id="CATRINA-protocol"><description>Teaching protocol; synthetic kinetics are independent of it.</description>')
  call add('<lidTemperature>'//trim(real_text(r%p%lid_c,1))//'</lidTemperature>')
  nstep=0
  if(r%p%mode==1)call protocol_step(nstep,'Reverse transcription',r%p%rt_c,r%p%rt_s,r%p%ramp_c_s,.false.)
  call protocol_step(nstep,'Polymerase activation',r%p%act_c,r%p%act_s,r%p%ramp_c_s,.false.)
  loopback=nstep+1
  call protocol_step(nstep,'Denaturation',r%p%den_c,r%p%den_s,r%p%ramp_c_s,.false.)
  call protocol_step(nstep,'Annealing and extension, data collected',r%p%ann_c,r%p%ann_s,r%p%ramp_c_s,.true.)
  nstep=nstep+1
  ! RDML defines repeat as total passes (indices 0 through repeat-1), not extra passes.
  call add('<step><nr>'//trim(integer_text(nstep))//'</nr><loop><goto>'//trim(integer_text(loopback))//'</goto><repeat>'// &
   trim(integer_text(r%p%cycles))//'</repeat></loop></step>')
  call add('</thermalCyclingConditions>')
  end if
  if(present(paired_note))then
   call add('<experiment id="Research"><description>'//trim(xe(paired_note))//'</description>')
  else
  call add('<experiment id="Research"><description>Research only. No eligibility, potency or clinical response inference.</description>')
  end if
  call add('<run id="Therapy-'//trim(integer_text(r%serial))//'">')
  if(with_program)call add('<thermalCyclingConditions id="CATRINA-protocol"/>')
  if(present(paired_note))then
   call add('<pcrFormat><rows>1</rows><columns>2</columns>')
  else
   call add('<pcrFormat><rows>32</rows><columns>32</columns>')
  end if
  call add('<rowLabel>ABC</rowLabel><columnLabel>123</columnLabel></pcrFormat>')
  do w=1,r%nm
   call add('<react id="'//trim(integer_text(w))//'"><sample id="R'//trim(integer_text(r%role(w)))//'_'//trim(xe(r%sample(w)))//'"/><data><tar id="'//trim(xe(r%target(w)))//'"/>')
   if(r%cq(w)>0)call add('<cq>'//trim(measurement_text(r%cq(w)))//'</cq>')
   do k=1,r%npnt(w)
    call add('<adp><cyc>'//trim(real_text(r%x(k,w),0))//'</cyc><fluor>'//trim(measurement_text(r%y(k,w)))//'</fluor></adp>')
   end do
   call add('</data></react>')
  end do
  call add('</run></experiment></rdml>')
  if(measurement_failed)call stop_measurement_export()
 end subroutine
 subroutine stop_measurement_export()
  used=0;output_size=0
  tmessage='Export stopped. A measurement could not be formatted.'
 end subroutine
 subroutine write_fault_details(r)
  type(therapy_run),intent(in)::r
  integer::i,j,g,total
  character(len=8)::applied
  logical::known
  known=r%virtual==1.and.(r%fault_version==2.or.r%fault_version==3)
  applied='unknown';if(r%virtual==0)applied='false'
  if(known)applied=merge('true ','false',r%applied_fault>0)
  call add('<faultDetails modelVersion="'//trim(integer_text(r%fault_version))//'" applied="'//trim(applied)//'" configuredScenario="'// &
   trim(integer_text(r%p%fault))//'">')
  if(.not.known)then
   call add('<note>Injection model unrecorded or imported data; profile selection is not a diagnosis. No affected readings inferred.</note></faultDetails>');return
  end if
  call add('<injectedScenario>'//trim(integer_text(r%applied_fault))//'</injectedScenario><name>'//trim(xe(fault_name(r%applied_fault)))//'</name>')
  call add('<mechanism>'//trim(xe(fault_mechanism(r%applied_fault)))//'</mechanism><effectiveSeed>'//trim(integer_text(r%simulation_seed))//'</effectiveSeed>')
  call add('<interpretation>Known synthetic injection metadata, independent of QC findings. Parameters are uncalibrated teaching assumptions.</interpretation>')
  select case(r%applied_fault)
  case(4,13)
   total=30;if(r%applied_fault==13)total=34
   call add('<parameters role="NTC" intendedCq="'//trim(integer_text(total))//'"/>')
  case(10)
   call add('<parameters channel="'//trim(xe(r%p%channels(1)))//'" remainingSignalFraction="0" baseline="50" readNoiseAmplitude="3"/>')
  case(16)
   if(r%cross_applied==1)then
    call add('<parameters customMatrix="true"/><formula>Custom matrix replaces the uniform preset; see customCrosstalk.</formula>')
   else
   call add('<parameters donorFraction="0.1" background="50" scope="same physical well only" compensationApplied="false"/>')
   call add('<formula>Yrecipient = Yclean_recipient + 0.1 * sum(Yclean_donor - 50); all donors read from the immutable clean matrix; clipped at zero.</formula>')
   end if
  end select
  total=0
  do i=1,r%nm
   if(fault_affects(r,i))total=total+1
  end do
  call add('<affectedReadings count="'//trim(integer_text(total))//'">')
  do i=1,r%nm
   if(.not.fault_affects(r,i))cycle
   g=reaction_gene(r,i)
   call add('<reading id="'//trim(integer_text(i))//'" well="'//trim(integer_text(r%well(i)))//'" tube="'// &
    trim(integer_text(r%p%tube(max(1,g))))//'" channel="'//trim(xe(r%channel(i)))//'" target="'//trim(xe(r%target(i)))//'" role="'// &
    trim(integer_text(r%role(i)))//'" sample="'//trim(xe(r%sample(i)))//'" extraction="'//trim(integer_text(r%ext(i)))//'" replicate="'//trim(integer_text(r%repn(i)))//'">')
   if(r%applied_fault==16)then
    do j=1,r%nm
     if(j==i.or.r%well(j)/=r%well(i))cycle
     if(cross_fraction(r,j,i)<=0)cycle
     if(r%cross_applied==1)then
     call add('<donor reading="'//trim(integer_text(j))//'" channel="'//trim(xe(r%channel(j)))//'" coefficient="'//trim(real_text(cross_fraction(r,j,i),9))//'"/>')
     else
      call add('<donor reading="'//trim(integer_text(j))//'" channel="'//trim(xe(r%channel(j)))//'" coefficient="0.1"/>')
     end if
    end do
   end if
   call add('</reading>')
  end do
  call add('</affectedReadings></faultDetails>')
 end subroutine
 subroutine write_custom_crosstalk(r)
  type(therapy_run),intent(in)::r
  integer::i,j,w,d,total
  if(r%cross_applied/=1)return
  call add('<customCrosstalk enabled="true" modelVersion="3" background="50" scope="same physical well" compensationApplied="false">')
  call add('<formula>Yrecipient = max(0, Ysource_recipient + sum(coefficient(donor,receiver)*(Ysource_donor-50))); immutable pre-mixing sources, after other scenario effects.</formula>')
  call add('<matrix>')
  do i=1,tg
   if(r%cross_names(i)=='')cycle
   do j=1,tg
    if(i==j.or.r%cross_names(j)=='')cycle
    call add('<pair donor="'//trim(xe(r%cross_names(i)))//'" receiver="'//trim(xe(r%cross_names(j)))//'" coefficient="'//trim(real_text(r%cross_coeff(i,j),9))//'"/>')
   end do
  end do
  call add('</matrix>');total=0
  do w=1,r%nm
   do d=1,r%nm
    if(cross_fraction(r,d,w)>0)then
     total=total+1;exit
    end if
   end do
  end do
  call add('<affectedReadings count="'//trim(integer_text(total))//'">')
  do w=1,r%nm
   total=0
   do d=1,r%nm
    if(cross_fraction(r,d,w)>0)total=total+1
   end do
   if(total==0)cycle
   call add('<reading id="'//trim(integer_text(w))//'" well="'//trim(integer_text(r%well(w)))//'" channel="'//trim(xe(r%channel(w)))//'">')
   do d=1,r%nm
    if(cross_fraction(r,d,w)<=0)cycle
    call add('<donor reading="'//trim(integer_text(d))//'" channel="'//trim(xe(r%channel(d)))//'" coefficient="'//trim(real_text(cross_fraction(r,d,w),9))//'"/>')
   end do
   call add('</reading>')
  end do
  call add('</affectedReadings><interpretation>Configured synthetic signal mixture, not evidence of a measured optical defect. Optical QC uses independent measured controls.</interpretation></customCrosstalk>')
 end subroutine
 subroutine therapy_record(r)
  type(therapy_run),intent(in)::r
  integer::w,k
  used=0
  if(r%virtual==0)then
   call add('MISSY-THERAPY-DATA-5')
  else if(r%cross_applied==1)then
   call add('MISSY-THERAPY-DATA-4')
  else
   call add('MISSY-THERAPY-DATA-3')
  end if
  call newline()
  call add(trim(r%format));call newline();call add(trim(r%sourcehash));call newline();call add(trim(r%source));call newline()
  call add(trim(integer_text(r%fault_version))//' '//trim(integer_text(r%applied_fault))//' '//trim(integer_text(r%simulation_seed)));call newline()
  if(r%cross_applied==1)then
   do w=1,tg
    call add(trim(r%cross_names(w)));call newline()
   end do
   do w=1,tg
    do k=1,tg
     call add(' '//trim(real_text(r%cross_coeff(w,k),9)))
    end do
    call newline()
   end do
  end if
  call add(trim(integer_text(r%virtual))//' '//trim(integer_text(r%complete))//' '//trim(integer_text(r%integrity))//' '// &
   trim(integer_text(r%nm))//' '//trim(integer_text(r%ncy)));call newline()
  do w=1,r%nm
   call add(trim(r%sample(w)));call newline();call add(trim(r%target(w)));call newline()
   if(r%virtual==0)then
    if(r%role_assigned(w))call add('user-')
    call add(trim(r%source_type(w)));call newline()
   end if
   call add(trim(integer_text(r%well(w)))//' '//trim(integer_text(r%repn(w))));call newline()
   call add(trim(r%channel(w)));call newline()
   call add(trim(integer_text(r%role(w)))//' '//trim(integer_text(r%physical(w)))//' '//trim(integer_text(r%ext(w)))//' '// &
    trim(integer_text(r%npnt(w)))//' '//trim(measurement_text(r%storedcq(w))));call newline()
   do k=1,r%npnt(w)
    call add(trim(real_text(r%x(k,w),0)));used=used+1;work(used:used)=' '
   end do
   call newline()
   do k=1,r%npnt(w)
    call add(trim(measurement_text(r%y(k,w))));used=used+1;work(used:used)=' '
   end do
   call newline()
  end do
 end subroutine
 subroutine therapy_export(which)
  integer,intent(in)::which
  integer,parameter::members=19
  character(len=40)::names(members),ids(members),media(members)
  character(len=64)::digests(members),sop_hash
  character(len=12)::origin
  character(len=16)::role_name(0:4)
  character(len=1),parameter::tab=achar(9)
  integer::n,k,points,cycle,counts(3)
  character(len=29)::created
  character(len=8),parameter::sensor_ids(3)=[character(len=8)::'block','sample','cover']
  character(len=16),parameter::locations(3)=[character(len=16)::'block','sample estimate','cover']
  character(len=346)::reported,computed
  character(len=32)::well,rep
  logical::has_sensors
  integer::offsets(members),sizes(members),i,s,st
  integer(c_int64_t)::crcs(members)
  real(c_double)::d,f
  ! Single-threaded browser scratch. Fully assigned before use.
  type(therapy_run),save::r
  output_size=0
  if(which<1.or.which>hn)return
  r=hist(which);n=0;created=iso_now()
  if(len_trim(created)==0)then
   tmessage='Export requires an available converter clock.';return
  end if
  role_name=[character(len=16)::'sample','NTC','NAC','positive','no-RT']
  origin='reported';if(r%virtual==1)origin='derived'
  call therapy_write_rdml(r)
  if(measurement_failed)return
  call entry('rdml_data.xml','core-file','application/xml')
  call therapy_write_profile(r%p);call entry('therapy-profile.json','therapy-profile','application/json')
  used=0;call add('<?xml version="1.0"?><researchQuality clinicalInterpretation="false" calibrator="sample-1">')
  do s=1,r%ns
   call assess_sample(r,s,st,d,f)
   call add('<sample name="'//trim(xe(r%samples(s)))//'" status="'//trim(integer_text(st))//'" deltaCq="'// &
    trim(real_text(d,6))//'"')
   if(st==1)then
    computed=profile_decimal(f)
    if(computed/='null')call add(' relativeIndex="'//trim(computed)//'"')
   end if
   call add('><finding>'//trim(xe(review_text(st)))//'</finding></sample>')
  end do
  call opt_evaluate(r,which)
  call add('<opticalQuality verdict="'//trim(opt_verdict())//'" policy="'//opt_policy//'" controlSet="'//trim(xe(op_setid))//'">'//trim(xe(op_note))//'</opticalQuality>')
  call add('</researchQuality>');call entry('research-quality.xml','research-qc','application/xml')
  used=0;call add('<?xml version="1.0"?><provenance engine="Fortran" format="missy-therapy-research/1" virtual="'// &
   trim(integer_text(r%virtual))//'" complete="'//trim(integer_text(r%complete))//'">')
  call add('<source name="'//trim(xe(r%source))//'" sha256="'//trim(r%sourcehash)//'" format="'//trim(xe(r%format))//'"/>')
  call add('<profile>'//trim(xe(profile_names(r%p%catalog)))//'</profile><seed>'//trim(integer_text(r%p%seed))//'</seed>')
  call add('<scenario>'//trim(integer_text(r%p%fault))//'</scenario><baseline>mean cycles 2-6; fixed net threshold</baseline>')
  call write_fault_details(r)
  call write_custom_crosstalk(r)
  call add('<layout>Normalized RDML measurement IDs; physical well, channel and replicate retained below and in normalized.txt.</layout>')
  do i=1,r%nm
   s=reaction_gene(r,i);st=0
   if(s>0.and.r%virtual==1)st=r%p%tube(s)
   call add('<reading id="'//trim(integer_text(i))//'" well="'//trim(integer_text(r%well(i)))//'" tube="'// &
    trim(integer_text(st))//'" channel="'//trim(xe(r%channel(i)))//'" replicate="'//trim(integer_text(r%repn(i)))//'"/>')
  end do
  call add('<limitations>Synthetic virtual kinetics are unvalidated. No product potency, clinical eligibility or editing percentage inferred. Imported data are not virtual data.</limitations></provenance>')
  call entry('source/provenance.xml','run-source','application/xml')
  call therapy_record(r);call entry('normalized.txt','native-text','text/plain')
  call opt_json(r,which);call entry('optical-results.json','optical-results','application/json')
  call opt_csv_output(which);call entry('optical-controls.csv','optical-controls','text/csv')
  used=0;call add('<?xml version="1.0"?><rdmlt xmlns="urn:rdmlt:1" version="1.0-draft" baseVersion="1.3" revision="research-1">')
  do i=1,n
   call add('<file href="'//trim(names(i))//'"/>')
  end do
  call add('</rdmlt>');call entry('rdmlt.xml','legacy-index','application/xml')

  used=0
  call add('{"schema":"missy.sample-roles.v1","name":"Recorded roles","rules":[],"overrides":[]}')
  if(allocated(role_files(which)%text))then
   used=len(role_files(which)%text);work(1:used)=role_files(which)%text
  end if
  call entry('analysis/sample-roles.sop.json','sample-role-sop','application/json')
  used=0
  call add('{"format":"missy-native-sop/1","title":"CATRINA run analysis","baseline":"Mean of acquired points 2 through 6",')
  call add('"crossing":"Linear interpolation of first rising crossing after baseline subtraction","threshold":'// &
   trim(real_text(r%p%threshold,9))//',"minimum_points":7,"result_only":"Retain source Cq when no curve is available",')
  call add('"profile":"therapy-profile.json","role_mapping":"analysis/sample-roles.sop.json","role_assignments":"analysis/reactions.tsv"}')
  sop_hash=sha256_hex(work,used);call entry('analysis/sop.json','sop-file','application/json')
  used=0
  call add('{"schema":"qpcr-sop-profile/1","version":"1","name":"CATRINA run analysis","reviewOnly":true,"locked":false,'// &
   '"procedure":"analysis/sop.json","procedure_sha256":"'//sop_hash//'","sample_roles":"analysis/sample-roles.sop.json",'// &
   '"run_profile":"therapy-profile.json","notes":"Review-only record; empty acceptance limits are unavailable.","targets":[')
  do i=1,r%nm
   if(any(r%target(1:i-1)==r%target(i)))cycle
   if(i/=1)call add(',')
   call add('{"match":'//json_label(r%target(i))//',"kind":"auto","cqMax":"","cqLate":"","quantMin":""}')
  end do
  call add('],"controls":[')
  s=0
  do i=1,4
   if(.not.any(r%role(1:r%nm)==i))cycle
   if(s>0)call add(',')
   s=s+1
   call add('{"name":"'//trim(role_name(i))//'","matchBy":"role","match":"'//trim(role_name(i))//'","targets":"*","expect":"'// &
    trim(merge('positive','negative',i==3))//'","cqLo":"","cqHi":"","minPerRun":0,"onFail":"review"}')
  end do
  call add('],"replicates":{"min":null,"positiveMin":null,"maxSd":null},"ic":{"referenceCq":"","maxShift":null},'// &
   '"run":{"minR2":null,"effMin":null,"effMax":null,"minLogs":null,"ntcGap":null,"editDelayHours":null,"maxZoneSpread":null}}')
  call entry('analysis/missy.sop.json','missy-sop-profile','application/json')

  used=0
  call add('reaction'//tab//'sample'//tab//'target'//tab//'role'//tab//'acquired_points'//tab//'stored_Cq'//tab//'analysis_Cq'//tab//'analysis_origin'//tab//'physical_index'//tab//'well'//tab//'channel'//tab//'replicate'//tab//'extraction');call newline()
  do i=1,r%nm
   reported='';computed=''
   if(r%storedcq(i)>0)reported=measurement_text(r%storedcq(i))
   if(r%cq(i)>0)computed=measurement_text(r%cq(i))
   call add(trim(integer_text(i))//tab//trim(r%sample(i))//tab//trim(r%target(i))//tab//trim(role_name(r%role(i)))// &
    tab//trim(integer_text(r%npnt(i)))//tab//trim(reported)//tab//trim(computed)//tab)
   if(r%cq(i)>0)then
    if(r%npnt(i)==0)then
     call add('source result')
    else
     call add('calculated')
    end if
   end if
   well='';rep=''
   if(r%well(i)>0)well=integer_text(r%well(i))
   if(r%repn(i)>0)rep=integer_text(r%repn(i))
   call add(tab//trim(integer_text(r%physical(i)))//tab//trim(well)//tab//trim(r%channel(i))//tab//trim(rep))
   call add(tab)
   if(r%role(i)==0.and.r%ext(i)>0)call add(trim(integer_text(r%ext(i))))
   call newline()
  end do
  call entry('analysis/reactions.tsv','reaction-qc','text/tab-separated-values')

  points=0;used=0
  call add('reaction'//tab//'cycle'//tab//'fluorescence');call newline()
  do i=1,r%nm
   do k=1,r%npnt(i)
    cycle=nint(r%x(k,i));points=points+1
    call add(trim(integer_text(i))//tab//trim(integer_text(cycle))//tab//trim(measurement_text(r%y(k,i))))
    call newline()
   end do
  end do
  call entry('telemetry/fluorescence.tsv','fluorescence','text/tab-separated-values')
  if(allocated(source_files(which)%text))then
   n=n+1;names(n)='source/original.bin';ids(n)='original-source';media(n)='application/octet-stream'
   digests(n)=source_digests(which);sizes(n)=len(source_files(which)%text)
   call zip_text(trim(names(n)),source_files(which)%text,sizes(n),offsets(n),crcs(n))
  end if
  has_sensors=allocated(sensor_files(which)%text);counts=0
  if(has_sensors)then
   used=len(sensor_files(which)%text);work(1:used)=sensor_files(which)%text
   call entry('telemetry/source-sensors.tsv','source-sensors','text/tab-separated-values')
   do k=1,3
    call write_sensor_table(sensor_files(which)%text,k,counts(k))
    if(counts(k)>0)call entry('telemetry/'//trim(sensor_ids(k))//'.tsv',trim(sensor_ids(k))//'-values','text/tab-separated-values')
   end do
  end if
  used=0
  call add('<?xml version="1.0" encoding="UTF-8"?><rdmlt xmlns="urn:rdmlt:1" version="1.0-draft" baseVersion="1.3" revision="2">')
  call add('<description>CATRINA research run. Fluorescence in source instrument units; cycle is the acquisition coordinate.</description>')
  do i=1,n
   call add('<file id="'//trim(ids(i))//'"><filename>'//trim(names(i))//'</filename><mediaType>'//trim(media(i))// &
    '</mediaType><sha256>'//digests(i)//'</sha256><byteCount>'//trim(integer_text(sizes(i)))//'</byteCount></file>')
  end do
  call add('<core><file id="core-file"/></core>')
  call add('<documentation id="procedure"><description>Recorded analysis and role policy</description><file id="sop-file"/>'// &
   '</documentation><documentation id="role-policy"><description>Applied sample-role policy</description><file id="sample-role-sop"/></documentation>')
  call add('<documentation id="mapping"><description>Each reaction matches its one-based RDML react ID. Only acquired cycle coordinates are present. '// &
   'Empty Cq cells indicate unavailable values. Recorded fluorescence units depend on the input source.</description><file id="reaction-qc"/></documentation>')
  if(has_sensors)call add('<documentation id="sensor-mapping"><description>Source temperatures in Celsius and timestamps in milliseconds. '// &
   'Empty fields are unavailable. time_axis identifies Unix or instrument-relative milliseconds.</description><file id="source-sensors"/></documentation>')
  call add('<software id="catrina"><name>MISSY CATRINA</name><version>Native RDMLt export 2</version></software>')
  call add('<provenance><source id="native-text"/>')
  if(allocated(source_files(which)%text))call add('<source id="original-source"/>')
  call add('<software id="catrina"/><created>'//trim(created)// &
   '</created><documentation id="mapping"/></provenance>')
  call add('<dictionary id="catrina-quantities" version="1"><authority>MISSY CATRINA</authority>'// &
   '<term id="signal-value" kind="quantity"><name>Fluorescence</name><definition>Value stored at an acquired cycle in input-specific units.</definition>'// &
   '<dimension>instrument signal</dimension><canonicalUnit>{instrument_unit}</canonicalUnit></term>'// &
   '<term id="temperature" kind="quantity"><name>Temperature</name><definition>Source-reported temperature in degrees Celsius.</definition>'// &
   '<dimension>temperature</dimension><canonicalUnit>Cel</canonicalUnit></term></dictionary>')
  call add('<instrument id="source-instrument"><description>Instrument identity as available in source provenance</description>')
  do k=1,3
   if(counts(k)>0)call add('<sensor id="'//trim(sensor_ids(k))//'" termId="temperature"><description>Source '//trim(locations(k))// &
    ' temperature</description><location>'//trim(locations(k))//'</location><quantity>Temperature</quantity><unit>Cel</unit></sensor>')
  end do
  call add('</instrument>')
  call add('<experiment id="Research"><run id="Therapy-'//trim(integer_text(r%serial))//'"><description>')
  if(r%virtual==1)then
   call add('Synthetic teaching run')
  else
   call add('Imported source measurements')
  end if
  call add('</description><documentation id="procedure"/><documentation id="mapping"/>')
  if(has_sensors)call add('<documentation id="sensor-mapping"/>')
  call add('<instrument id="source-instrument"/><availability section="series" status="present"/>'// &
   '<availability section="acquisition" status="not recorded"/>')
  do k=1,3
   if(counts(k)==0)cycle
   call add('<temperatureLog id="log-'//trim(sensor_ids(k))//'"><description>Source temperatures. Instrument-relative timestamps retain their origin;'// &
    ' Unix elapsed time is relative to the first timestamp in the source log. Source clocks are not synchronized.</description>'// &
    '<sensor id="'//trim(sensor_ids(k))//'"/><timeOrigin><clock>elapsed</clock><referenceEvent id="origin-'// &
    trim(sensor_ids(k))//'"/></timeOrigin><table><file id="'//trim(sensor_ids(k))// &
    '-values"/><storage>TSV</storage><rowCount>'//trim(integer_text(counts(k)))//'</rowCount>')
   call col('elapsed','Elapsed source time','s','reported');call col('temperature','Source temperature','Cel','reported')
   call add('</table></temperatureLog>')
  end do
  call add('<series id="reaction-fluorescence"><quantity>Fluorescence by reaction and acquired cycle</quantity><unit>{instrument_unit}</unit>'// &
   '<origin>'//trim(origin)//'</origin><table><file id="fluorescence"/><storage>TSV</storage><rowCount>'//trim(integer_text(points))//'</rowCount>')
  call col('reaction','RDML react ID','1','reported')
  call col('cycle','Acquired cycle','1','reported')
  call col('fluorescence','Stored fluorescence','{instrument_unit}',trim(origin))
  call add('</table></series>')
  do k=1,3
   if(counts(k)>0)call add('<event id="origin-'//trim(sensor_ids(k))//'"><time><elapsed unit="s" origin="derived">0</elapsed>'// &
    '<clock>elapsed</clock></time><severity>information</severity><type>Reference origin of '//trim(locations(k))//' source log</type></event>')
  end do
  do i=1,r%nm
   call add('<react id="'//trim(integer_text(i))//'"><sample id="R'//trim(integer_text(r%role(i)))//'_'//trim(xe(r%sample(i)))// &
    '"/><data><tar id="'//trim(xe(r%target(i)))//'"/>')
   if(r%storedcq(i)>0)call add('<result><description>Source Cq</description><state>determined</state><cq unit="1" origin="reported">'// &
    trim(measurement_text(r%storedcq(i)))//'</cq></result>')
   if(r%npnt(i)>0.and.r%cq(i)>0)then
    call add('<result><description>Calculated Cq</description><state>determined</state><cq unit="1" origin="derived">'// &
     trim(measurement_text(r%cq(i)))//'</cq></result>')
   else if(r%cq(i)<=0)then
    call add('<result><description>No available Cq</description><state>unknown</state></result>')
   end if
   call add('</data></react>')
  end do
  call add('</run></experiment></rdmlt>')
  call entry('rdmlt_data.xml','manifest','application/xml')
  if(measurement_failed)then
   call stop_measurement_export();return
  end if
  call zip_directory(names,offsets,crcs,sizes,n)
  call set_name('MISSY_CATRINA_PRAME_run_'//trim(integer_text(r%serial))//'.rdmlt')
  tmessage='RDMLt exported with raw measurements, profile, research QC and source/fault provenance.'
 contains
  subroutine entry(path,id,mime)
   character(len=*),intent(in)::path,id,mime
   n=n+1;names(n)=path;ids(n)=id;media(n)=mime
   digests(n)=sha256_hex(work,used)
   call zip_entry(path,offsets(n),crcs(n),sizes(n))
  end subroutine
  subroutine col(id,quantity,unit,basis)
   character(len=*),intent(in)::id,quantity,unit,basis
   call add('<column id="'//id//'"><quantity>'//quantity//'</quantity><unit>'//unit//'</unit><dataType>float64</dataType>'// &
    '<missingValue>NA</missingValue><origin>'//basis//'</origin></column>')
  end subroutine
 end subroutine
 subroutine therapy_export_all()
  integer(c_int8_t),allocatable::bundle(:)
  character(len=:),allocatable::member
  character(len=40)::names(th)
  integer::offsets(th),sizes(th),i,j,n,outer,stat,completed
  integer(c_int64_t)::crcs(th)
  output_size=0
  if(active.or.hn==0)return
  outer=0;completed=0
  do i=1,hn
   call therapy_export(i);n=output_size
   if(n<=0)return
   if(n>max_output-outer-4096)exit
   allocate(character(len=n)::member,stat=stat)
   if(stat/=0)exit
   do j=1,n
    member(j:j)=transfer(output(j),' ')
   end do
   output_size=outer
   if(outer>0)then
    output(1:outer)=bundle
    deallocate(bundle)
   end if
   names(i)='therapy-'//trim(integer_text(i))//'.rdmlt';sizes(i)=n
   call zip_text(trim(names(i)),member,n,offsets(i),crcs(i))
   deallocate(member);outer=output_size
   if(i<hn)then
    allocate(bundle(outer),stat=stat)
    if(stat/=0)exit
    bundle=output(1:outer)
   end if
   completed=i
  end do
  if(completed/=hn)then
   output_size=0;tmessage='Batch exceeds available memory. Export individual runs.';return
  end if
  call zip_directory(names(1:hn),offsets(1:hn),crcs(1:hn),sizes(1:hn),hn)
  call set_name('MISSY_CATRINA_PRAME_all_runs.zip')
 end subroutine

 subroutine line(s,n,pos,out,ok)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(inout)::pos
  character(len=*),intent(out)::out
  logical,intent(out)::ok
  integer::j,k
  out='';ok=.false.;if(pos>n)return
  j=index(s(pos:n),achar(10));if(j==0)j=n-pos+2
  k=j-1;if(k>0)then
   if(s(pos+k-1:pos+k-1)==achar(13))k=k-1
  end if
  if(k>len(out))return
  if(k>0)out=s(pos:pos+k-1)
  pos=pos+j;ok=.true.
 end subroutine
 subroutine numbers(s,n,a,count,ok,measurement_from)
  character(len=*),intent(in)::s
  integer,intent(in)::n,count
  real(c_double),intent(out)::a(count)
  logical,intent(out)::ok
  integer,optional,intent(in)::measurement_from
  integer::i,k,first
  logical::b
  first=count+1
  if(present(measurement_from))first=measurement_from
  i=1;ok=.false.
  do k=1,count
   call skip_space(s,n,i);call json_number(s,n,i,a(k),b,k>=first);if(.not.b)return
  end do
  call skip_space(s,n,i);if(i<=n)return
  ok=.true.
 end subroutine
 subroutine therapy_import(s,n)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  ! Single-threaded browser scratch. Fully assigned before use.
  type(therapy_run),save::r
  character(len=45000)::buf
  integer::pos,w,k,j
  real(c_double)::a(5),vals(tc)
  type(therapy_profile)::check_cross
  logical::ok,found,v2,v3,v4,v5
  tmessage='Invalid or unsupported measurement stream. No data imported.'
  if(active.or.hn>=th)return
  pos=1;r=therapy_run(p=tp);r%serial=hn+1
  call line(s,n,pos,buf,ok);if(.not.ok)return
  v5=trim(buf)=='MISSY-THERAPY-DATA-5'
  v4=trim(buf)=='MISSY-THERAPY-DATA-4'
  v3=trim(buf)=='MISSY-THERAPY-DATA-3'.or.v4.or.v5
  v2=trim(buf)=='MISSY-THERAPY-DATA-2'.or.v3
  if(.not.v2.and.trim(buf)/='MISSY-THERAPY-DATA-1')return
  call line(s,n,pos,r%format,ok);if(.not.ok)return
  call line(s,n,pos,r%sourcehash,ok);if(.not.ok)return
  call line(s,n,pos,r%source,ok);if(.not.ok)return
  if(v3)then
   call line(s,n,pos,buf,ok);if(.not.ok)return
   call numbers(trim(buf),len_trim(buf),a(1:3),3,ok);if(.not.ok)return
   if(any(abs(a(1:3)-anint(a(1:3)))>0))return
   if(a(1)<0.or.a(1)>3.or.a(2)<0.or.a(2)>16.or.a(3)<0.or.a(3)>10000000)return
   r%fault_version=nint(a(1));r%applied_fault=nint(a(2));r%simulation_seed=nint(a(3))
  end if
  if(v4)then
   do w=1,tg
    call line(s,n,pos,r%cross_names(w),ok);if(.not.ok)return
   end do
   do w=1,tg
    call line(s,n,pos,buf,ok);if(.not.ok)return
    call numbers(trim(buf),len_trim(buf),vals(:tg),tg,ok,1);if(.not.ok)return
    r%cross_coeff(w,:)=vals(:tg)
   end do
   check_cross=therapy_profile();check_cross%cross_enabled=1;check_cross%cross_channels=r%cross_names;check_cross%cross_matrix=r%cross_coeff
   if(.not.cross_ok(check_cross).or.r%fault_version/=3)return
   r%cross_applied=1;r%p%cross_enabled=1;r%p%cross_channels=r%cross_names;r%p%cross_matrix=r%cross_coeff
  else if(r%fault_version==3)then
   return
  end if
  call line(s,n,pos,buf,ok);if(.not.ok)return
  call numbers(trim(buf),len_trim(buf),a,5,ok);if(.not.ok)return
  if(any(abs(a-anint(a))>0))return
  if(a(1)<0.or.a(1)>1.or.a(2)<0.or.a(2)>1.or.a(3)<0.or.a(3)>1)return
  if(a(4)<1.or.a(4)>tm.or.a(5)<0.or.a(5)>tc)return
  r%virtual=nint(a(1));r%complete=nint(a(2));r%integrity=nint(a(3));r%nm=nint(a(4));r%ncy=nint(a(5))
  if(v4.and.r%virtual/=1)return
  if(v5.and.r%virtual/=0)return
  do w=1,r%nm
   call line(s,n,pos,r%sample(w),ok);if(.not.ok.or.len_trim(r%sample(w))==0)return
   ! Fortran comparison pads with spaces. Reject lossy identifiers at intake.
   j=pos
   call line(s,n,pos,r%target(w),ok);if(.not.ok.or.len_trim(r%target(w))==0)return
   k=pos-j-1
   if(k>0)then
    if(s(j+k-1:j+k-1)==achar(13))k=k-1
   end if
   if(k/=len_trim(r%target(w)).or.r%target(w)(1:1)==' ')return
   do j=1,k
    if(iachar(r%target(w)(j:j))<32.or.iachar(r%target(w)(j:j))>126)return
   end do
   if(v5)then
    call line(s,n,pos,buf,ok);if(.not.ok)return
    select case(trim(buf))
    case('toi','ref','')
     r%source_type(w)=buf(1:3)
    case('user-toi','user-ref')
     r%source_type(w)=buf(6:8);r%role_assigned(w)=.true.
    case default
     return
    end select
    do j=1,w-1
     if(r%target(j)/=r%target(w))cycle
     if(r%source_type(j)/=r%source_type(w).or.(r%role_assigned(j).neqv.r%role_assigned(w)))then
      tmessage='Conflicting declarations for the same target. No data imported.';return
     end if
    end do
   end if
   if(v2)then
    call line(s,n,pos,buf,ok);if(.not.ok)return
    call numbers(trim(buf),len_trim(buf),a(1:2),2,ok);if(.not.ok)return
    if(any(abs(a(1:2)-anint(a(1:2)))>0).or.any(a(1:2)<0).or.any(a(1:2)>10000))return
    r%well(w)=nint(a(1));r%repn(w)=nint(a(2))
    call line(s,n,pos,r%channel(w),ok);if(.not.ok)return
    if(len_trim(r%channel(w))>0)then
     if(.not.identifier(r%channel(w)))return
    end if
   end if
   call line(s,n,pos,buf,ok);if(.not.ok)return
   call numbers(trim(buf),len_trim(buf),a,5,ok,measurement_from=5);if(.not.ok)return
   if(any(abs(a(1:4)-anint(a(1:4)))>0))return
   if(a(1)<0.or.a(1)>4.or.a(2)<0.or.a(2)>10000.or.a(3)<0.or.a(3)>12)return
   if(a(4)<0.or.a(4)>tc.or.a(5)<0.or.a(5)>tc)return
   ! Zero is the missing-Cq sentinel. A result-only file can have no
   ! cycle count, in which case only the engine limit is known.
   if(r%ncy>0.and.a(5)>r%ncy)then
    tmessage='Reported Cq exceeds the declared cycle count. No data imported.';return
   end if
   r%role(w)=nint(a(1));r%physical(w)=nint(a(2));r%ext(w)=nint(a(3));r%npnt(w)=nint(a(4));r%storedcq(w)=a(5)
   if(r%npnt(w)>r%ncy)return
   call line(s,n,pos,buf,ok);if(.not.ok)return
   call numbers(trim(buf),len_trim(buf),r%x(1:r%npnt(w),w),r%npnt(w),ok);if(.not.ok)return
   call line(s,n,pos,buf,ok);if(.not.ok)return
   call numbers(trim(buf),len_trim(buf),r%y(1:r%npnt(w),w),r%npnt(w),ok,measurement_from=1);if(.not.ok)return
   do k=1,r%npnt(w)
    if(r%x(k,w)<1.or.r%x(k,w)>r%ncy.or.abs(r%x(k,w)-anint(r%x(k,w)))>0)return
    if(k>1)then
     if(r%x(k,w)<=r%x(max(1,k-1),w))return
    end if
    if(abs(r%y(k,w))>1d12)return
   end do
   if(r%role(w)==0)then
    found=.false.
    do j=1,r%ns
     if(r%samples(j)==r%sample(w))then
      r%si(w)=j;found=.true.;exit
     end if
    end do
    if(.not.found)then
     if(r%ns==ts)return
     r%ns=r%ns+1;r%si(w)=r%ns;r%samples(r%ns)=r%sample(w)
    end if
   end if
  end do
  call skip_space(s,n,pos);if(pos<=n)return
  if(allocated(source_files(0)%text))then
   if(source_digests(0)/=r%sourcehash)then
    tmessage='The staged source bytes do not match the normalized source SHA-256.';return
   end if
  end if
  if(.not.matching_sensor_source(r%sourcehash))then
   tmessage='Sensor telemetry has invalid fields or a different source SHA-256.';return
  end if
  call calculate_cq(r);hn=hn+1;hist(hn)=r;chosen=hn;review_sample=1
  tmessage='Imported measurements. Confirm target/reference mapping and completion in Quality review.'
  do w=1,r%nm
   if(r%virtual==0.and.r%source_type(w)=='')then
    tmessage='Missing target roles. Reimport and select roles before RDMLt export.';return
   end if
   if(reaction_gene(r,w)==0)tmessage='Unmapped target ID or role: '//trim(r%target(w))//'. Check the profile before analysis.'
  end do
 end subroutine
 subroutine therapy_file(a,n)
  integer(c_int),value::n
  integer(c_int8_t),intent(in)::a(n)
  character(len=:),allocatable::s
  integer::i,before
  before=hn
  if(n<1.or.n>4194304)then
   call finish_sidecars(0)
   tmessage='Input exceeds 4 MiB normalized-data/profile limit.';return
  end if
  allocate(character(len=n)::s)
  do i=1,n
   s(i:i)=achar(iand(int(a(i)),255))
  end do
  if(index(s,'MISSY-THERAPY-DATA-1')==1.or.index(s,'MISSY-THERAPY-DATA-2')==1.or.index(s,'MISSY-THERAPY-DATA-3')==1.or.index(s,'MISSY-THERAPY-DATA-4')==1.or.index(s,'MISSY-THERAPY-DATA-5')==1)then
   call therapy_import(s,n)
  else
   call therapy_profile_load(s,n)
  end if
  call finish_sidecars(merge(hn,0,hn>before))
  deallocate(s)
 end subroutine
end module
