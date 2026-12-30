! SPDX-License-Identifier: GPL-3.0-only
! Native profile parsing, ZIP-store/CRC, RDML serialization and native-package import.
module native_io
 use profile_codec, only: profile_string,profile_number,profile_decimal
 use iso_c_binding
 use native_codec, only: inflate_fixed, inflate_blocks, sha256_hex
 use native_model
 use json_fortran_browser_strings, only:escape_string,lowercase_string
 implicit none
 logical,save::profile_applied=.false.
 character(len=*),parameter::exact_key='"nativeRecordExact"'
 character(len=*),parameter::exact_start=exact_key//':{"recordSha256":"'
 character(len=*),parameter::exact_values='","mixAndScenario":['
 character(len=*),parameter::precision_note='Native text rounds mixing fractions to 1e-9 and scenario values to 0.001. Keep the full RDMLt archive.'
 integer,parameter::cap=33554432,input_cap=67108864,max_output=1073741824
 ! Package bytes for the host; grows on demand (the host reads the pointer after each export).
 integer(c_int8_t),allocatable,target,save::output(:)
 integer,save::output_size=0,name_size=0
 character(c_char),target,save::output_name(80)
 ! Export text buffer, allocated once at startup (a static buffer would be embedded in the module as blanks).
 integer,parameter::work_cap=50331648
 character(len=:),allocatable,save::work
 type archive_t
  integer(c_int8_t),allocatable::bytes(:)
  character(len=64)::record_sha=''
  real(c_double)::inputs(8)=0
 end type
 type(archive_t),save::archives(maxruns)
 integer,save::used=0
 integer(c_int64_t),save::crc_table(0:255)=0
 logical,save::crc_ready=.false.
contains
! @nativefn NR2-M02-F0030
 subroutine crc_init()
  ! Standard reflected CRC-32 table (polynomial EDB88320); results equal the bitwise loop.
  integer(c_int64_t)::c
  integer::n,k
  do n=0,255
   c=int(n,c_int64_t)
   do k=1,8
    if(iand(c,1_c_int64_t)/=0)then
     c=ieor(shiftr(c,1),3988292384_c_int64_t)
    else
     c=shiftr(c,1)
    end if
   end do
   crc_table(n)=c
  end do
  crc_ready=.true.
 end subroutine
! @nativefn NR2-M02-F0032
 subroutine ensure_output(n)
  ! Capacity of at least n bytes, doubling, keeping the bytes already written.
  integer,intent(in)::n
  integer(c_int8_t),allocatable::t(:)
  integer::m
  if(.not.allocated(output))allocate(output(cap))
  if(size(output)>=n)return
  m=size(output)
  do while(m<n.and.m<max_output)
   m=min(max_output,2*m)
  end do
  if(m<n)return
  allocate(t(m));t(1:output_size)=output(1:output_size);call move_alloc(t,output)
 end subroutine
! @nativefn NR2-M02-F0031
 subroutine ensure_work()
  if(.not.allocated(work))allocate(character(len=work_cap)::work)
 end subroutine
! @nativefn NR2-M02-F0001
 subroutine add(s)
  character(len=*),intent(in)::s
  integer::n
  call ensure_work()
  n=len_trim(s)
  if(used+n>len(work))then
   message='Export exceeds the native buffer limit.';return
  end if
  work(used+1:used+n)=s(1:n);used=used+n
 end subroutine
! @nativefn NR2-M02-F0002
 subroutine newline()
  call add(achar(10))
 end subroutine
! @nativefn NR2-M02-F0003
 subroutine set_name(s)
  character(len=*),intent(in)::s
  integer::i
  name_size=min(80,len_trim(s));output_name=c_null_char
  do i=1,name_size
   output_name(i)=s(i:i)
  end do
 end subroutine
! @nativefn NR2-M02-F0004
 subroutine put_byte(v)
  integer,intent(in)::v
  integer::b
  if(.not.allocated(output))call ensure_output(cap)
  if(output_size>=size(output))call ensure_output(output_size+1)
  if(output_size>=size(output))return
  b=iand(v,255);if(b>127)b=b-256
  output_size=output_size+1;output(output_size)=int(b,c_int8_t)
 end subroutine
! @nativefn NR2-M02-F0005
 subroutine put_int(v,n)
  integer(c_int64_t),intent(in)::v
  integer,intent(in)::n
  integer::i
  do i=0,n-1
   call put_byte(int(iand(shiftr(v,8*i),255_c_int64_t)))
  end do
 end subroutine
! @nativefn NR2-M02-F0006
 integer(c_int64_t) function crc_text(s,n) result(crc)
  integer,intent(in)::n
  character(len=*),intent(in)::s
  integer(c_int64_t)::c
  integer::i,j
  c=4294967295_c_int64_t
  if(crc_ready)then
   do i=1,n
    c=ieor(crc_table(iand(ieor(c,int(iachar(s(i:i)),c_int64_t)),255_c_int64_t)),shiftr(c,8))
   end do
   crc=ieor(c,4294967295_c_int64_t);return
  end if
  do i=1,n
   c=ieor(c,int(iachar(s(i:i)),c_int64_t))
   do j=1,8
    if(iand(c,1_c_int64_t)/=0)then
     c=ieor(shiftr(c,1),3988292384_c_int64_t)
    else
     c=shiftr(c,1)
    end if
   end do
  end do
  crc=ieor(c,4294967295_c_int64_t)
 end function
! @nativefn NR2-M02-F0007
 subroutine zip_entry(name,offset,crc,sz)
  character(len=*),intent(in)::name
  integer,intent(out)::offset,sz
  integer(c_int64_t),intent(out)::crc
  integer::i
  offset=output_size;sz=used;crc=crc_text(work,used);
  call put_int(int(z'04034B50',c_int64_t),4);call put_int(20_c_int64_t,2)
  call put_int(0_c_int64_t,2);call put_int(0_c_int64_t,2);call put_int(2162688_c_int64_t,4)
  call put_int(crc,4);call put_int(int(sz,c_int64_t),4);call put_int(int(sz,c_int64_t),4)
  call put_int(int(len_trim(name),c_int64_t),2);call put_int(0_c_int64_t,2)
  
  do i=1,len_trim(name)
   call put_byte(iachar(name(i:i)))
  end do
  
  do i=1,used
   call put_byte(iachar(work(i:i)))
  end do
  
 end subroutine
! @nativefn NR2-M02-F0008
 subroutine zip_directory(names,offsets,crcs,sizes,n)
  integer,intent(in)::n,offsets(n),sizes(n)
  character(len=*),intent(in)::names(n)
  integer(c_int64_t),intent(in)::crcs(n)
  integer::start,i,j,sz
  start=output_size
  do i=1,n
   call put_int(int(z'02014B50',c_int64_t),4);call put_int(20_c_int64_t,2);call put_int(20_c_int64_t,2)
   call put_int(0_c_int64_t,2);call put_int(0_c_int64_t,2);call put_int(2162688_c_int64_t,4)
   call put_int(crcs(i),4);call put_int(int(sizes(i),c_int64_t),4);call put_int(int(sizes(i),c_int64_t),4)
   call put_int(int(len_trim(names(i)),c_int64_t),2)
   call put_int(0_c_int64_t,2);call put_int(0_c_int64_t,2);call put_int(0_c_int64_t,2)
   call put_int(0_c_int64_t,2);call put_int(2162688_c_int64_t,4);call put_int(int(offsets(i),c_int64_t),4)
   do j=1,len_trim(names(i))
    call put_byte(iachar(names(i)(j:j)))
   end do
  end do
  sz=output_size-start;call put_int(int(z'06054B50',c_int64_t),4)
  call put_int(0_c_int64_t,2);call put_int(0_c_int64_t,2);call put_int(int(n,c_int64_t),2)
  call put_int(int(n,c_int64_t),2);call put_int(int(sz,c_int64_t),4);call put_int(int(start,c_int64_t),4)
  call put_int(0_c_int64_t,2)
 end subroutine
 ! Version 3 stores two mix fractions as billionths, then six scenario inputs
 ! in thousandths on a separate line. Preserve values off either grid in full
 ! archives without changing that text or the accepted numerical domain.
 logical function off_record_grid(value,scale) result(off_grid)
  real(c_double),intent(in)::value,scale
  integer::encoded
  real(c_double)::decoded
  ! Use the same scalar integer conversion and division as the v3 codec.
  encoded=nint(value*scale)
  decoded=real(encoded,c_double)/scale
  off_grid=abs(value-decoded)>0d0
 end function

 logical function needs_exact_inputs(r) result(needed)
  type(run_t),intent(in)::r
  integer::i
  needed=.true.
  do i=1,2
   if(off_record_grid(r%mix(i),1d9))return
  end do
  do i=1,6
   if(off_record_grid(r%params(i),1000d0))return
  end do
  needed=.false.
 end function

 integer(c_int) function native_record_inputs(slot,values) bind(c) result(ok)
  integer(c_int),value::slot
  real(c_double),intent(out)::values(8)
  values=0;ok=0
  if(slot<1.or.slot>nh)return
  values(1:2)=history(slot)%mix;values(3:8)=history(slot)%params;ok=1
 end function

 ! The optional tail uses a fixed grammar. A digest ties the values to this
 ! record, while the numeric checks prevent replacing its stored settings.
 logical function restore_exact_inputs(tail,record,r) result(ok)
  character(len=*),intent(in)::tail,record
  type(run_t),intent(inout)::r
  real(c_double)::v(8)
  integer::i,j,n
  logical::parsed,integral
  ok=.false.;n=len_trim(tail)
  if(n<100.or.n>512)return
  if(index(tail,exact_start)/=1)return
  i=len(exact_start)+1
  if(tail(i:i+63)/=sha256_hex(record,len(record)))return
  i=i+64
  if(index(tail(i:),exact_values)/=1)return
  i=i+len(exact_values)
  do j=1,8
   call profile_number(tail,n,i,v(j),parsed,integral)
   if(.not.parsed.or.i>n)return
   if(j<8)then
    if(tail(i:i)/=',')return
    i=i+1
   end if
  end do
  if(i+2/=n)return
  if(tail(i:n)/=']}}')return
  if(any(v(1:2)<0d0).or.any(v(1:2)>1d0))return
  if(any(abs(v(3:8))>2147483.647d0))return
  do j=1,2
   if(nint(v(j)*1d9)/=nint(r%mix(j)*1d9))return
  end do
  do j=1,6
   if(nint(v(j+2)*1000d0)/=nint(r%params(j)*1000d0))return
  end do
  if(r%scenario>0)then
   if(.not.parameters_valid(r%scenario,v(3:8)))return
  else
   if(any(abs(v(3:8))>0d0))return
  end if
  r%mix=v(1:2);r%params=v(3:8);ok=.true.
 end function

! @nativefn NR2-M02-F0009
 subroutine write_record(r,bundled)
  type(run_t),intent(in)::r
  logical,optional,intent(in)::bundled
  integer::i,j
  if(.not.present(bundled))then
   if(needs_exact_inputs(r))message=precision_note
  end if
  used=0;call add('MISSY-NATIVE-3');call newline()
  call add(trim(integer_text(r%nw))//' '//trim(integer_text(r%ncy))//' '//trim(integer_text(r%status))//' ' &
   //trim(integer_text(r%seed))//' '//trim(integer_text(r%ne))//' '//trim(integer_text(r%nr))//' ' &
   //trim(integer_text(r%copies))//' '//trim(integer_text(r%threshold))//' '//trim(integer_text(r%fault))//' ' &
   //trim(integer_text(r%nt))//' '//trim(integer_text(nint(r%elapsed*1000)))//' '//trim(integer_text(nint(r%maxgap*1000))))
  call newline()
  call add(trim(integer_text(r%scenario))//' '//trim(integer_text(r%planned_cycles)))
  do j=1,6
   used=used+1;work(used:used)=' ';call add(trim(integer_text(nint(r%params(j)*1000))))
  end do
  call newline()
  call add(trim(integer_text(r%mix_mode))//' '//trim(integer_text(nint(r%mix(1)*1d9)))//' '//trim(integer_text(nint(r%mix(2)*1d9))));call newline()
  do j=1,r%nw
   call add(trim(integer_text(r%present(j))))
   if(j<r%nw)then
    used=used+1;work(used:used)=' '
   end if
  end do
  call newline()
  do i=1,r%ncy
   do j=1,r%nw
    call add(trim(integer_text(nint(r%y(i,j))))//' ')
    ! Explicit delimiter because add trims trailing whitespace.
    if(j<r%nw)then
     used=used+1;work(used:used)=' '
    end if
   end do
   call newline()
   do j=1,r%nw
    call add(trim(integer_text(nint(r%y2(i,j)))))
    if(j<r%nw)then
     used=used+1;work(used:used)=' '
    end if
   end do
   call newline()
  end do
  do i=1,r%nt
   do j=1,6
    call add(trim(integer_text(nint(r%trace(j,i)*1000))))
    if(j<6)then
     used=used+1;work(used:used)=' '
    end if
   end do
   call newline()
  end do
 end subroutine
! @nativefn NR2-M02-F0010
 subroutine write_rdml(r)
  type(run_t),intent(in)::r
  integer::i,w,s,channel,pos
  character(len=3)::role
  used=0;s=r%ne*r%nr
  call add('<?xml version="1.0" encoding="UTF-8"?><rdml xmlns="http://www.rdml.org" version="1.3">')
  call add('<id><publisher>MISSY native preview</publisher><serialNumber>NATIVE-'//trim(integer_text(r%serial))// &
   '</serialNumber></id><dye id="FAM"><description>Simulated probe fluorescence</description></dye>')
  call add('<dye id="YY"><description>Simulated second detection channel</description></dye>')
  call add('<target id="DNA-target"><type>toi</type><dyeId id="FAM"/></target>')
  call add('<target id="YY-target"><type>ref</type><dyeId id="YY"/></target>')
  do w=1,r%nw
   role='unk';if(w==s+1.or.w>=s+4)role='pos'
   if(w==s+2)role='ntc'
   if(w==s+3)role='nac'
   call add('<sample id="well-'//trim(integer_text(w))//'"><type>'//trim(role)//'</type></sample>')
  end do
  call add('<experiment id="Native-'//trim(integer_text(r%serial))//'"><run id="Native-'// &
   trim(integer_text(r%serial))//'"><pcrFormat><rows>16</rows><columns>24</columns><rowLabel>ABC</rowLabel>'// &
   '<columnLabel>123</columnLabel></pcrFormat>')
  do w=1,r%nw
   if(r%present(w)==0)cycle
   pos=recorded_position(r%scenario,r%params,w,r%ne,r%nr)
   call add('<react id="'//trim(integer_text(pos+1))//'"><sample id="well-'//trim(integer_text(w))//'"/><vol>20</vol>')
   do channel=1,2
    if(channel==1)then
     call add('<data><tar id="DNA-target"/>')
     if(r%cq(w)>0)call add('<cq>'//trim(real_text(r%cq(w),4))//'</cq>')
    else
     call add('<data><tar id="YY-target"/>')
     if(r%cq2(w)>0)call add('<cq>'//trim(real_text(r%cq2(w),4))//'</cq>')
    end if
    do i=1,r%ncy
     if(channel==1)then
      if(r%y(i,w)<0)cycle
      call add('<adp><cyc>'//trim(integer_text(i))//'</cyc><fluor>'//trim(integer_text(nint(r%y(i,w))))//'</fluor></adp>')
     else
      if(r%y2(i,w)<0)cycle
      call add('<adp><cyc>'//trim(integer_text(i))//'</cyc><fluor>'//trim(integer_text(nint(r%y2(i,w))))//'</fluor></adp>')
     end if
    end do
    call add('</data>')
   end do
   call add('</react>')
  end do
  call add('</run></experiment></rdml>')
 end subroutine
! @nativefn NR2-M02-F0011
 subroutine export_run_reduced(r)
  type(run_t),intent(in)::r
  character(len=40)::names(4)
  integer::offsets(4),sizes(4),i,j
  character(len=:),allocatable::escaped
  integer(c_int64_t)::crcs(4)
  names=[character(len=40)::'rdml_data.xml','native-run.txt','source/fault-provenance.json','rdmlt.xml']
  output_size=0;call write_rdml(r);call zip_entry(trim(names(1)),offsets(1),crcs(1),sizes(1))
  call write_record(r);call zip_entry(trim(names(2)),offsets(2),crcs(2),sizes(2))
  used=0;call add('{"format":"missy-native-provenance/1","engine":"fortran","simulated":true,'// &
   '"monitorGapLimitC":2,"monitorPersistenceMs":2000,"injectedSecondaryBiasC":')
  call add(trim(integer_text(r%fault*5))//',"maxSensorGapC":'//trim(real_text(r%maxgap,3))// &
   ',"status":'//trim(integer_text(r%status))//',"seed":'//trim(integer_text(r%seed))// &
   ',"extractions":'//trim(integer_text(r%ne))//',"replicates":'//trim(integer_text(r%nr))// &
   ',"startingCopies":'//trim(integer_text(r%copies))//',"netThreshold":'//trim(integer_text(r%threshold))// &
   ',"plannedCycles":'//trim(integer_text(r%planned_cycles))//',"acquisitionCyclesReached":'//trim(integer_text(r%ncy))// &
   ',"elapsedSeconds":'//trim(real_text(r%elapsed,3))// &
   ',"commonCause":"shared virtual plant, browser, computer","checkpointRecovery":false,"scenarioCode":'// &
   trim(integer_text(r%scenario))//',"deliberateScenario":')
  if(r%scenario==0)then
   call add('false')
  else
   call add('true,"scenarioId":"'//trim(scenario_ids(r%scenario))//'","kind":"'//trim(scenario_kinds(r%scenario))//'","title":"')
   call escape_string(trim(scenario_titles(r%scenario)),escaped,.false.);call add(escaped//'","parameters":[')
   do j=1,6
    call escape_string(trim(parameter_names(j,r%scenario)),escaped,.false.)
    call add('{"name":"'//escaped//'","value":'//trim(real_text(r%params(j),3))//'}')
    if(j<6)call add(',')
   end do
   call add(']')
  end if
  if(needs_exact_inputs(r))call add(',"precisionWarning":"'//precision_note//'"')
  call add(',"limitations":"Reduced generic DNA probe workflow; experimental RDMLt; no claim of legacy SOP equivalence"}')
  call zip_entry(trim(names(3)),offsets(3),crcs(3),sizes(3))
  used=0;call add('<?xml version="1.0"?><rdmlt xmlns="urn:rdmlt:1" version="1.0-draft" baseVersion="1.3" revision="2">')
  do i=1,3
   call add('<file id="file-'//trim(integer_text(i))//'"><filename>'//trim(names(i))// &
    '</filename><byteCount>'//trim(integer_text(sizes(i)))//'</byteCount></file>')
  end do
  call add('<core><file id="file-1"/></core><description>Experimental reduced native edition. '// &
   'ZIP entries use CRC-32, not authenticated signatures. Native run telemetry is in native-run.txt.</description></rdmlt>')
  call zip_entry(trim(names(4)),offsets(4),crcs(4),sizes(4));call zip_directory(names,offsets,crcs,sizes,4)
  call set_name('MISSY_native_run_'//trim(integer_text(r%serial))//'.rdmlt')
 end subroutine
! @nativefn NR2-M02-F0021
 subroutine export_all_runs_reduced()
  integer(c_int8_t),allocatable::bundle(:)
  character(len=40)::names(maxruns)
  integer::offsets(maxruns),sizes(maxruns),i,j,n,outer_size
  integer(c_int64_t)::crcs(maxruns)
  if(nh==0)then
   output_size=0;message='No stored virtual runs to export.';return
  end if
  call ensure_output(cap);allocate(bundle(cap));outer_size=0
  do i=1,nh
   call export_run_reduced(history(i));n=output_size
   if(n>len(work).or.outer_size+n+200*(nh+1)>cap)then
    output_size=0;message='Run archive exceeds the export buffer. Export runs individually.'
    deallocate(bundle);return
   end if
   do j=1,n
    work(j:j)=achar(iand(int(output(j)),255))
   end do
   used=n
   output(1:outer_size)=bundle(1:outer_size);output_size=outer_size
   names(i)='MISSY_native_run_'//trim(integer_text(i))//'.rdmlt'
   call zip_entry(trim(names(i)),offsets(i),crcs(i),sizes(i))
   outer_size=output_size;bundle(1:outer_size)=output(1:outer_size)
  end do
  call zip_directory(names(1:nh),offsets(1:nh),crcs(1:nh),sizes(1:nh),nh)
  call set_name('MISSY_all_virtual_runs.rdmlt.zip')
  message='All '//trim(integer_text(nh))//' stored virtual runs packaged as individual RDMLt files.'
  deallocate(bundle)
 end subroutine
! @nativefn NR2-M02-F0012
 subroutine write_profile()
  integer::i,j,saved_scenario
  saved_scenario=p_scenario;if(preview_mode.and..not.pv_bg)saved_scenario=pv_saved_scenario
  used=0;call add('{"format":"missy-native-profile/3","runs":'//trim(integer_text(p_runs))// &
   ',"extractions":'//trim(integer_text(p_ext))//',"replicates":'//trim(integer_text(p_rep))// &
   ',"copies":'//trim(integer_text(p_copies))//',"threshold":'//trim(integer_text(p_threshold))// &
   ',"seed":'//trim(integer_text(p_seed))//',"fault":'//trim(integer_text(p_fault))// &
   ',"speed":'//trim(integer_text(p_speed))//',"scenario":'//trim(integer_text(saved_scenario))//',"scenarioBank":[')
  do j=1,51
   do i=1,6
    if(j>1.or.i>1)call add(',')
    if(off_record_grid(scenario_bank(i,j),1000d0))then
     call add(trim(profile_decimal(scenario_bank(i,j))))
    else
     call add(trim(real_text(scenario_bank(i,j),3)))
    end if
   end do
  end do
  call add('],"crosstalkEnabled":'//trim(integer_text(p_mix_mode))//',"crosstalkMatrix":[0,'//trim(profile_decimal(p_mix(1)))//','//trim(profile_decimal(p_mix(2)))//',0]}')
 end subroutine
 subroutine export_profile()
  integer::i
  call write_profile()
  output_size=0
  do i=1,used
   call put_byte(iachar(work(i:i)))
  end do
  call set_name('MISSY_native_profile.json')
 end subroutine
! @nativefn NR2-M02-F0013
 integer function byte_at(a,i)result(v)
  integer(c_int8_t),intent(in)::a(*)
  integer,intent(in)::i
  v=iand(int(a(i)),255)
 end function
! @nativefn NR2-M02-F0014
 integer(c_int64_t) function read_int(a,i,n)result(v)
  integer(c_int8_t),intent(in)::a(*)
  integer,intent(in)::i,n
  integer::j
  v=0
  do j=0,n-1
   v=ior(v,shiftl(int(byte_at(a,i+j),c_int64_t),j*8))
  end do
 end function
! @nativefn NR2-M02-F0015
 subroutine skip_space(s,n,i)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(inout)::i
  do while(i<=n)
   if(index(' '//achar(9)//achar(10)//achar(13),s(i:i))==0)exit
   i=i+1
  end do
 end subroutine
! @nativefn NR2-M02-F0019
 subroutine json_number(s,n,i,v,ok)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(inout)::i
  real(c_double),intent(out)::v
  logical,intent(out)::ok
  integer::sg,es,expn,digits,frac,c,start
  v=0;ok=.false.;sg=1;es=1;expn=0;frac=0;digits=0
  if(i>n)return
  if(s(i:i)=='-')then
   sg=-1;i=i+1
  end if
  if(i>n)return
  start=i
  do while(i<=n)
   c=iachar(s(i:i))-48;if(c<0.or.c>9)exit
   if(i>start.and.s(start:start)=='0')return
   digits=digits+1;if(digits>12)return
   v=v*10+c;i=i+1
  end do
  if(digits==0)return
  if(i<=n)then
   if(s(i:i)=='.')then
    i=i+1;start=i
    do while(i<=n)
     c=iachar(s(i:i))-48;if(c<0.or.c>9)exit
     frac=frac+1;if(frac>9)return
     v=v+c*10d0**(-frac);i=i+1
    end do
    if(i==start)return
   end if
  end if
  if(i<=n)then
   if(s(i:i)=='e'.or.s(i:i)=='E')then
    i=i+1;if(i>n)return
    if(s(i:i)=='+'.or.s(i:i)=='-')then
     if(s(i:i)=='-')es=-1
     i=i+1
    end if
    start=i
    do while(i<=n)
     c=iachar(s(i:i))-48;if(c<0.or.c>9)exit
     expn=expn*10+c;if(expn>30)return
     i=i+1
    end do
    if(i==start)return
   end if
  end if
  v=sg*v*10d0**(es*expn);ok=ieee_is_finite(v)
 end subroutine
! @nativefn NR2-M02-F0020
 subroutine parse_profile(s,n)
  integer,intent(in)::n
  character(len=*),intent(in)::s
  character(len=32)::key,fmt
  character(len=16),parameter::keys(8)=[character(len=16)::'runs','extractions','replicates','copies','threshold','seed','fault','speed']
  integer::i,k,idx,values(8),seen(14),sc,countv,mixmode
  real(c_double)::v,pars(6),bank(6,51),arr(306),mixrates(2)
  logical::ok,integral
  values=[p_runs,p_ext,p_rep,p_copies,p_threshold,p_seed,p_fault,p_speed]
  seen=0;sc=0;bank=scenario_defaults;pars=0;fmt='';i=1;mixmode=0;mixrates=[.08d0,0d0]
  message='Invalid profile JSON or parameter bounds. Nothing changed.'
  call skip_space(s,n,i);if(i>n)return
  if(s(i:i)/='{')return
  i=i+1
  do
   call skip_space(s,n,i);if(i>n)return
   call profile_string(s,n,i,key,ok);if(.not.ok)return
   call skip_space(s,n,i);if(i>n)return
   if(s(i:i)/=':')return
   i=i+1;call skip_space(s,n,i);if(i>n)return
   idx=0
   do k=1,8
    if(trim(key)==trim(keys(k)))idx=k
   end do
   if(key=='format')idx=9
   if(key=='scenario')idx=10
   if(key=='parameters')idx=11
   if(key=='scenarioBank')idx=12
   if(key=='crosstalkEnabled')idx=13
   if(key=='crosstalkMatrix')idx=14
   if(idx==0)return
   if(seen(idx)/=0)return
   seen(idx)=1
   if(idx==9)then
    call profile_string(s,n,i,fmt,ok);if(.not.ok)return
   else if(idx==11.or.idx==12.or.idx==14)then
    if(s(i:i)/='[')return
    i=i+1;countv=6;if(idx==12)countv=306
    if(idx==14)countv=4
    do k=1,countv
     call skip_space(s,n,i);call profile_number(s,n,i,v,ok,integral);if(.not.ok)return
     arr(k)=v;call skip_space(s,n,i);if(i>n)return
     if(k<countv)then
      if(s(i:i)/=',')return
      i=i+1
     end if
    end do
    if(s(i:i)/=']')return
    i=i+1
    if(idx==11)pars=arr(1:6)
    if(idx==12)bank=reshape(arr,[6,51])
    if(idx==14)then
     if(arr(1)>0.or.arr(4)>0.or.any(arr(:4)<0).or.any(arr(:4)>1))return
     mixrates=arr(2:3)
    end if
   else
    call profile_number(s,n,i,v,ok,integral);if(.not.ok.or..not.integral)return
    if(v<0.or.v>10000000.or.abs(v-anint(v))>0)return
    if(idx<=8)values(idx)=nint(v)
    if(idx==10)sc=nint(v)
    if(idx==13)mixmode=nint(v)
   end if
   call skip_space(s,n,i);if(i>n)return
   if(s(i:i)=='}')exit
   if(s(i:i)/=',')return
   i=i+1
  end do
  i=i+1;call skip_space(s,n,i);if(i<=n)return
  if(any(seen(1:9)==0))return
  if(fmt/='missy-native-profile/1'.and.fmt/='missy-native-profile/2'.and.fmt/='missy-native-profile/3')return
  if(fmt/='missy-native-profile/1'.and.seen(10)==0)return
  if(fmt=='missy-native-profile/3'.and.any(seen(13:14)==0))return
  if(fmt/='missy-native-profile/3'.and.any(seen(13:14)/=0))return
  if(mixmode<0.or.mixmode>1)return
  if(fmt=='missy-native-profile/1')then
   if(any(seen(10:12)/=0))return
   sc=0
  end if
  if(sc<0.or.sc>51)return
  do k=1,51
   if(.not.parameters_valid(k,bank(:,k)))return
  end do
  if(seen(11)==1)then
   if(sc==0)return
   if(.not.parameters_valid(sc,pars))return
   bank(:,sc)=pars
  end if
  if(values(1)<1.or.values(1)>20.or.values(2)<1.or.values(2)>3.or.values(3)<1.or.values(3)>maxrep)return
  if(values(4)<1.or.values(4)>10000000.or.values(5)<20.or.values(5)>2000)return
  if(values(6)<1.or.values(6)>999999.or.values(7)>1.or.values(8)<24.or.values(8)>5000)return
  p_runs=values(1);p_ext=values(2);p_rep=values(3);p_copies=values(4);p_threshold=values(5)
  p_seed=values(6);p_fault=values(7);p_speed=values(8);p_scenario=sc;scenario_bank=bank;p_mix_mode=mixmode;p_mix=mixrates
  profile_applied=.true.
  message='Profile and scenario bank validated and loaded in Fortran.'
 end subroutine
! @nativefn NR2-M02-F0016
 subroutine parse_numbers(s,out,n,ios)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(out)::out(n),ios
  integer::i,k,sgn,digits,c
  integer(c_int64_t)::v
  out=0;ios=1;i=1
  do k=1,n
   do while(i<=len(s))
    if(index(' '//achar(9)//achar(13),s(i:i))==0)exit
    i=i+1
   end do
   if(i>len(s))return
   sgn=1;if(s(i:i)=='-')then
    sgn=-1;i=i+1
   end if
   v=0;digits=0
   do while(i<=len(s))
    c=iachar(s(i:i))-48;if(c<0.or.c>9)exit
    digits=digits+1;v=v*10+c;if(v>2147483647_c_int64_t)return
    i=i+1
   end do
   if(digits==0)return
   if(i<=len(s))then
    if(index(' '//achar(9)//achar(13),s(i:i))==0)return
   end if
   out(k)=int(v)*sgn
  end do
  if(i<=len_trim(s))return
  ios=0
 end subroutine
! @nativefn NR2-M02-F0017
 subroutine import_record(s,n,exact)
  character(len=*),optional,intent(in)::exact
  integer,intent(in)::n
  character(len=*),intent(in)::s
  type(run_t),allocatable::r
  integer::pos,j,k,i,ios,tm,gap,previous_ms,nums(maxw),version
  message='Invalid native run record; no history changed.'
  if(nh>=maxruns)return
  pos=index(s(1:n),achar(10));if(pos==0)return
  version=0
  if(s(1:pos-1)=='MISSY-NATIVE-1')version=1
  if(s(1:pos-1)=='MISSY-NATIVE-2')version=2
  if(s(1:pos-1)=='MISSY-NATIVE-3')version=3
  if(version==0)return
  allocate(r)
  k=pos+1;j=index(s(k:n),achar(10));if(j==0)return
  call parse_numbers(s(k:k+j-2),nums,12,ios);if(ios/=0)return
  r%nw=nums(1);r%ncy=nums(2);r%status=nums(3);r%seed=nums(4);r%ne=nums(5);r%nr=nums(6)
  r%copies=nums(7);r%threshold=nums(8);r%fault=nums(9);r%nt=nums(10);tm=nums(11);gap=nums(12)
  if(r%ne<1.or.r%ne>3.or.r%nr<1.or.r%nr>maxrep.or.r%nw/=run_well_count(r%ne,r%nr))return
  if(r%ncy<0.or.r%ncy>45.or.r%nt<0.or.r%nt>maxtrace.or.r%status<1.or.r%status>7)return
  if(r%threshold<20.or.r%threshold>2000.or.tm<0.or.gap<0)return
  if(r%copies<1.or.r%copies>10000000.or.r%fault<0.or.r%fault>1.or.r%seed<1)return
  r%elapsed=tm/1000d0;r%maxgap=gap/1000d0;pos=k+j
  if(version>=2)then
   j=index(s(pos:n),achar(10));if(j==0)return
   call parse_numbers(s(pos:pos+j-2),nums,8,ios);if(ios/=0)return
   r%scenario=nums(1);r%planned_cycles=nums(2);r%params=real(nums(3:8),c_double)/1000;pos=pos+j
   if(r%scenario<0.or.r%scenario>51.or.r%planned_cycles<1.or.r%planned_cycles>45)return
   if(r%scenario>0)then
    if(.not.parameters_valid(r%scenario,r%params))return
   end if
   if(version==3)then
    j=index(s(pos:n),achar(10));if(j==0)return
    call parse_numbers(s(pos:pos+j-2),nums,3,ios);if(ios/=0)return
    if(nums(1)<0.or.nums(1)>1.or.any(nums(2:3)<0).or.any(nums(2:3)>1000000000))return
    r%mix_mode=nums(1);r%mix=real(nums(2:3),c_double)/1d9;pos=pos+j
   end if
   j=index(s(pos:n),achar(10));if(j==0)return
   call parse_numbers(s(pos:pos+j-2),nums,r%nw,ios);if(ios/=0)return
   if(any(nums(1:r%nw)<0).or.any(nums(1:r%nw)>1))return
   r%present(1:r%nw)=nums(1:r%nw);pos=pos+j
  else
   r%y2=-1
  end if
  do i=1,r%ncy
   j=index(s(pos:n),achar(10));if(j==0)return
   call parse_numbers(s(pos:pos+j-2),nums,r%nw,ios);if(ios/=0)return
   if(any(nums(1:r%nw)<-1).or.any(nums(1:r%nw)>65535))return
   r%y(i,1:r%nw)=real(nums(1:r%nw),c_double);pos=pos+j
   if(version>=2)then
    j=index(s(pos:n),achar(10));if(j==0)return
    call parse_numbers(s(pos:pos+j-2),nums,r%nw,ios);if(ios/=0)return
    if(any(nums(1:r%nw)<-1).or.any(nums(1:r%nw)>65535))return
    r%y2(i,1:r%nw)=real(nums(1:r%nw),c_double);pos=pos+j
   end if
  end do
  previous_ms=-1
  do i=1,r%nt
   j=index(s(pos:n),achar(10));if(j==0)return
   call parse_numbers(s(pos:pos+j-2),nums,6,ios);if(ios/=0)return
   if(nums(1)<0.or.int(nums(1),c_int64_t)>int(tm,c_int64_t)+50)return
   if(any(nums(2:5)<-5000).or.any(nums(2:5)>125000))return
   if(nums(6)<4000.or.nums(6)>100000)return
   if(nums(1)<=previous_ms)return
   previous_ms=nums(1)
   r%trace(:,i)=real(nums(1:6),c_double)/1000;pos=pos+j
  end do
  if(pos<=n)then
   if(len_trim(s(pos:n))>0)return
  end if
  if(present(exact))then
   if(len_trim(exact)>0)then
    if(version/=3)return
    if(.not.restore_exact_inputs(exact,s(:n),r))return
   end if
  end if
  r%serial=nh+1;call analyse(r);nh=nh+1;history(nh)=r;selected=nh
  message='Native RDMLt run loaded and analysed in Fortran.'
 end subroutine
 ! A full R2 archive has a fixed inventory plus optional telemetry and two scans per cycle.
 ! The reduced edition used four stored files, with rdmlt.xml as its companion.
 function package_name(i,ncy,telemetry,reduced) result(name)
  integer,intent(in)::i,ncy
  logical,intent(in)::telemetry,reduced
  character(len=40)::name
  character(len=40),parameter::base(11)=[character(len=40)::'rdml_data.xml','native-run.txt','source/fault-provenance.json', &
   'source/run-input.json','source/simulator-record.json','source/simulator-chemistry.json','analysis/temperature-statistics.json', &
   'analysis/evaluation.json','analysis/assay-detail.json','analysis/sop.json','analysis/missy.sop.json']
  character(len=20),parameter::tel(17)=[character(len=20)::'block-1','block-2','lid','heat-sink','reference','setpoint', &
   'tec-duty-1','tec-duty-2','tec-current-1','tec-current-2','lid-duty','fan-duty','fan-speed','liquid-estimate-1', &
   'liquid-estimate-2','firmware','plant-model']
  integer::k
  name=''
  if(reduced.and.i==4)then
   name='rdmlt.xml'
  else if(i<=11)then
   name=base(i)
  else
   k=i-11
   if(telemetry)then
    if(k<=17)then
     name='telemetry/'//trim(tel(k))//'.tsv';return
    end if
    k=k-17
   end if
   if(k<=2*ncy)then
    name='acquisitions/read-'//trim(integer_text((k+1)/2))//'-'//trim(integer_text(2-mod(k,2)))//'.tsv'
   else if(k==2*ncy+1)then
    name='rdmlt_data.xml'
   end if
  end if
 end function

 ! A record-only import can read older/repacked packages with a different inventory.
 ! Both paths verify actual contents and any manifest digests before changing history.
 logical function validate_package(a,n,record,full,exact) result(ok)
  character(len=512),intent(out)::exact
  integer,intent(in)::n
  integer(c_int8_t),intent(in)::a(n)
  character(len=:),allocatable,intent(out)::record
  logical,intent(out)::full
  integer,parameter::max_entries=200
  integer::offset(max_entries),ends(max_entries),sizes(max_entries)
  character(len=100)::names(max_entries),name
  character(len=64)::hashes(max_entries)
  character(len=:),allocatable::manifest,block
  integer::i,j,k,p,l,nl,extra,comment,sz,raw,method,start,cd,eocd,countf,flags,expected,nsigned
  integer::ncy,lf,nums(12),ios,pos,beg,last,fn,at,tail,kind
  integer(c_int64_t)::unpacked
  logical::signed_file(max_entries),replay,telemetry,core,has_companion,ok_stream
  ok=.false.;full=.false.;replay=.true.;core=.false.;has_companion=.false.;unpacked=0
  signed_file=.false.;names='';ncy=0;exact=''
  if(n<22)return
  eocd=n-21
  do while(eocd>=max(1,n-21-65535))
   if(read_int(a,eocd,4)==int(z'06054B50',c_int64_t))then
    if(eocd+21+read_int(a,eocd+20,2)==n)exit
   end if
   eocd=eocd-1
  end do
  if(eocd<max(1,n-21-65535))return
  if(read_int(a,eocd+4,4)/=0)return
  countf=int(read_int(a,eocd+8,2))
  if(countf<2.or.countf>max_entries.or.countf/=read_int(a,eocd+10,2))return
  if(read_int(a,eocd+16,4)>=eocd)return
  cd=1+int(read_int(a,eocd+16,4));p=cd
  if(read_int(a,eocd+12,4)/=eocd-cd)return
  if(eocd+21/=n)replay=.false.
  call crc_init()
  do i=1,countf
   if(p+45>=eocd)return
   if(read_int(a,p,4)/=int(z'02014B50',c_int64_t))return
   if(read_int(a,p+34,2)/=0.or.read_int(a,p+42,4)>=cd-1)return
   flags=int(read_int(a,p+8,2));method=int(read_int(a,p+10,2))
   if(iand(flags,not(2054))/=0.or.(method/=0.and.method/=8))return
   kind=int(iand(shiftr(read_int(a,p+38,4),28),15_c_int64_t))
   if(kind/=0.and.kind/=8)return
   nl=int(read_int(a,p+28,2));extra=int(read_int(a,p+30,2));comment=int(read_int(a,p+32,2))
   if(nl<1.or.nl>len(name).or.p+46+nl+extra+comment>eocd)return
   if(extra+comment/=0)replay=.false.
   l=1+int(read_int(a,p+42,4))
   if(l+29>=cd)return
   if(read_int(a,l,4)/=int(z'04034B50',c_int64_t))return
   if(any(a(p+6:p+29)/=a(l+4:l+27)))return
   if(l+30+nl>cd)return
   if(any(a(p+46:p+45+nl)/=a(l+30:l+29+nl)))return
   if(read_int(a,p+20,4)>n.or.read_int(a,p+24,4)>work_cap)return
   sz=int(read_int(a,p+20,4));raw=int(read_int(a,p+24,4))
   start=l+30+nl+int(read_int(a,l+28,2))
   if(start+sz>cd)return
   if(read_int(a,l+28,2)/=0)replay=.false.
   name=''
   do j=1,nl
    k=byte_at(a,l+29+j)
    if(k<33.or.k>126.or.index(achar(92)//':',achar(k))/=0)return
    name(j:j)=achar(k)
   end do
   if(name(1:1)=='/'.or.index('/'//trim(name)//'/','/../')/=0.or.index('/'//trim(name)//'/','/./')/=0)return
   if(index('/'//trim(name)//'/','//')/=0.or.any(names(:i-1)==name))return
   names(i)=name;offset(i)=l;ends(i)=start+sz;sizes(i)=raw
   unpacked=unpacked+raw;if(unpacked>512_c_int64_t*1024*1024)return
   if(method==0)then
    if(sz/=raw)return
    do j=1,sz
     work(j:j)=achar(byte_at(a,start+j-1))
    end do
   else
    ok_stream=inflate_fixed(a(start:start+sz-1),work,raw)
    if(.not.ok_stream)ok_stream=inflate_blocks(a(start:start+sz-1),work,raw)
    if(.not.ok_stream)return
   end if
   if(crc_text(work,raw)/=read_int(a,p+16,4))return
   hashes(i)=sha256_hex(work,raw)
   select case(trim(name))
   case('native-run.txt')
    record=work(:raw)
   case('source/fault-provenance.json')
    at=index(work(:raw),exact_key)
    if(at>0)then
     if(at<=1.or.raw-at+1>len(exact))return
     if(work(at-1:at-1)/=',')return
     exact=work(at:raw)
    end if
   case('rdml_data.xml')
    core=index(work(:raw),'<publisher>MISSY native')/=0
   case('rdmlt_data.xml')
    manifest=work(:raw);has_companion=.true.
   case('rdmlt.xml')
    if(.not.allocated(manifest))manifest=work(:raw)
   end select
   p=p+46+nl+extra+comment
  end do
  if(p/=eocd.or..not.core.or..not.allocated(record))return
  ! The entire local file area must be accounted for once. Directory ordering is arbitrary.
  p=1
  do i=1,countf
   k=0
   do j=1,countf
    if(offset(j)==p)k=j
   end do
   if(k==0)return
   p=ends(k)
  end do
  if(p/=cd)return
  pos=index(record,achar(10))+1;if(pos<=1)return
  lf=index(record(pos:),achar(10));if(lf<2)return
  call parse_numbers(record(pos:pos+lf-2),nums,12,ios);if(ios/=0)return
  ncy=nums(2);if(ncy<0.or.ncy>45)return
  nsigned=0;pos=1
  if(allocated(manifest))then
   do
    beg=index(manifest(pos:),'<filename>');if(beg==0)exit
    beg=pos+beg-1;last=index(manifest(beg:),'</file>');if(last==0)return
    last=beg+last-2;block=manifest(beg:last);pos=last+8
    fn=index(block,'</filename>');if(fn<=11.or.fn-11>len(name))return
    name=block(11:fn-1);k=0
    do j=1,countf
     if(names(j)==name)k=j
    end do
    if(k==0)return
    if(signed_file(k))return
    at=index(block,'<sha256>')
    if(at>0)then
     if(index(block(at:),'<sha256>'//hashes(k)//'</sha256>')/=1)return
     signed_file(k)=.true.;nsigned=nsigned+1
    end if
    at=index(block,'<byteCount>')
    if(at>0)then
     tail=index(block(at:),'<byteCount>'//trim(integer_text(sizes(k)))//'</byteCount>')
     if(tail/=1)return
    end if
   end do
   if(has_companion.and.index(manifest,'<description>MISSY native Fortran edition simulated instrument record with telemetry</description>')/=0)then
    if(nsigned/=countf-1)return
   end if
  end if
  telemetry=any(names(:countf)=='telemetry/block-1.tsv')
  expected=12+2*ncy;if(telemetry)expected=expected+17
  if(has_companion.and.countf==expected.and.nsigned==countf-1.and.replay)then
   full=.true.
   do i=1,expected
    if(.not.any(names(:countf)==package_name(i,ncy,telemetry,.false.)))full=.false.
   end do
  end if
  ! Never trust an extension carried by an unverified or reduced archive.
  if(len_trim(exact)>0)then
   if(.not.full)return
   do i=1,countf
    if(names(i)=='native-run.txt'.or.names(i)=='source/fault-provenance.json')then
     if(.not.signed_file(i))return
    end if
   end do
  end if
  ok=.true.
 end function

! @nativefn NR2-M02-F0018
 subroutine load_file(a,n)
  integer,intent(in)::n
  integer(c_int8_t),intent(in)::a(n)
  integer::i,lead,before,ios
  character(len=:),allocatable::record
  integer(c_int8_t),allocatable::copy(:)
  logical::full
  character(len=512)::exact
  profile_applied=.false.
  if(preview_mode)call cancel_preview()
  if(running)then
   message='Stop generation before importing files.';return
  end if
  if(n<2.or.n>input_cap)then
   message='File empty or larger than the 64 MiB native input limit.';return
  end if
  call ensure_work()
  lead=1
  do while(lead<n)
   if(index(' '//achar(9)//achar(10)//achar(13),achar(byte_at(a,lead)))==0)exit
   lead=lead+1
  end do
  if(byte_at(a,lead)==123)then
   if(n>65536)then
    message='Profile exceeds 64 KiB.';return
   end if
   do i=1,n
    work(i:i)=achar(byte_at(a,i))
   end do
   call parse_profile(work,n);return
  end if
  message='Invalid or unsupported native RDMLt package. No history changed.'
  if(nh>=maxruns)then
   message='History is full (32 runs). No run added.';return
  end if
  message='Requires an R2-compatible run record. No run added.'
  if(.not.validate_package(a,n,record,full,exact))return
  if(full)then
   allocate(copy(n),stat=ios)
   if(ios/=0)then
    message='Insufficient memory to retain the original run package.';return
   end if
   copy=a
  end if
  before=nh
  call import_record(record,len(record),exact)
  if(nh==before)return
  if(full)then
   history(nh)%archive_slot=nh
   call move_alloc(copy,archives(nh)%bytes)
   archives(nh)%inputs(1:2)=history(nh)%mix;archives(nh)%inputs(3:8)=history(nh)%params
   call write_record(history(nh),.true.)
   archives(nh)%record_sha=sha256_hex(work,used)
  else
   history(nh)%archive_slot=-1
   message='Native record loaded. Original companion files are unavailable on re-export.'
  end if
 end subroutine
end module
