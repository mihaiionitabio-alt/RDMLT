! SPDX-License-Identifier: GPL-3.0-only
module run_sidecars
 use iso_c_binding
 use therapy_model, only: th
 use package_digest, only: sha256_hex
 implicit none
 private
 public :: native_role_sop,native_run_telemetry,finish_sidecars,matching_sensor_source,role_files,sensor_files
 public :: native_run_source,source_files,source_digests
 type :: payload
  character(len=:),allocatable :: text
 end type
 type(payload),save :: role_files(0:th),sensor_files(0:th),source_files(0:th)
 character(len=64),save::source_digests(0:th)=''
 character,parameter :: tab=achar(9)
 character(len=*),parameter :: sensor_header='source_sha256'//tab//'source_field'//tab//'row'//tab//'time_axis'//tab// &
  'time_ms'//tab//'block_C'//tab//'sample_C'//tab//'cover_C'//tab//'channel'//tab//'valid'
contains
 logical function stage(bytes,n,limit,item) result(ok)
  integer(c_int8_t),intent(in)::bytes(*)
  integer,intent(in)::n,limit
  type(payload),intent(inout)::item
  integer::i,b
  if(allocated(item%text))deallocate(item%text)
  ok=n==0
  if(n<=0.or.n>limit)return
  allocate(character(len=n)::item%text)
  do i=1,n
   b=int(bytes(i))
   if((b<32.and.b/=9.and.b/=10.and.b/=13).or.b>126)then
    deallocate(item%text);return
   end if
   item%text(i:i)=achar(b)
  end do
  ok=.true.
 end function
 integer(c_int) function native_run_source(bytes,n) bind(c) result(ok)
  integer(c_int8_t),intent(in)::bytes(*)
  integer(c_int),value::n
  integer::i,stat
  ok=0
  if(allocated(source_files(0)%text))deallocate(source_files(0)%text)
  source_digests(0)=''
  if(n<0.or.n>67108864)return
  if(n>0)then
   allocate(character(len=n)::source_files(0)%text,stat=stat)
   if(stat/=0)return
   do i=1,n
    source_files(0)%text(i:i)=transfer(bytes(i),' ')
   end do
   source_digests(0)=sha256_hex(source_files(0)%text,n)
  end if
  ok=1
 end function
 integer(c_int) function native_role_sop(bytes,n) bind(c) result(ok)
  integer(c_int8_t),intent(in)::bytes(*)
  integer(c_int),value::n
  ok=0
  if(.not.stage(bytes,n,262144,role_files(0)))return
  if(n>0)then
   if(index(role_files(0)%text,'missy.sample-roles.v1')==0.or.index(adjustl(role_files(0)%text),'{')/=1)then
    deallocate(role_files(0)%text);return
   end if
  end if
  ok=1
 end function
 integer(c_int) function native_run_telemetry(bytes,n) bind(c) result(ok)
  integer(c_int8_t),intent(in)::bytes(*)
  integer(c_int),value::n
  ok=0
  if(.not.stage(bytes,n,4194304,sensor_files(0)))return
  if(n>0)then
   if(index(sensor_files(0)%text,sensor_header//achar(10))/=1.and. &
      index(sensor_files(0)%text,sensor_header//achar(13)//achar(10))/=1)then
    deallocate(sensor_files(0)%text);return
   end if
  end if
  ok=1
 end function
 logical function matching_sensor_source(digest) result(ok)
  character(len=*),intent(in)::digest
  integer::i,j,k,first,last,eol,offset,rows
  character(len=:),allocatable::line
  ok=.true.
  if(.not.allocated(sensor_files(0)%text))return
  ok=.false.
  if(len_trim(digest)/=64.or.verify(trim(digest),'0123456789abcdefABCDEF')/=0)return
  i=index(sensor_files(0)%text,achar(10))+1;rows=0
  do while(i<=len(sensor_files(0)%text))
   eol=index(sensor_files(0)%text(i:),achar(10))
   if(eol==0)eol=len(sensor_files(0)%text)-i+2
   line=sensor_files(0)%text(i:i+eol-2);i=i+eol
   if(len(line)==0)return
   if(line(len(line):)==achar(13))line=line(:len(line)-1)
   first=1
   do k=1,10
    offset=index(line(first:),tab)
    if((offset==0).neqv.(k==10))return
    last=len(line);if(offset>0)last=first+offset-2
    select case(k)
    case(1)
     if(line(first:last)/=trim(digest))return
    case(2)
     if(last<first)return
    case(3)
     if(last<first.or.verify(line(first:last),'0123456789')/=0)return
    case(4)
     if(line(first:last)/='unix'.and.line(first:last)/='instrument_relative')return
    case default
     do j=first,last
      if(index('0123456789.eE+-',line(j:j))==0)return
     end do
    end select
    first=last+2
   end do
   rows=rows+1
  end do
  ok=rows>0
 end function
 subroutine finish_sidecars(slot)
  integer,intent(in)::slot
  if(slot>0.and.slot<=th)then
   call move_alloc(source_files(0)%text,source_files(slot)%text)
   source_digests(slot)=source_digests(0)
   call move_alloc(role_files(0)%text,role_files(slot)%text)
   call move_alloc(sensor_files(0)%text,sensor_files(slot)%text)
  else
   if(allocated(source_files(0)%text))deallocate(source_files(0)%text)
   if(allocated(role_files(0)%text))deallocate(role_files(0)%text)
   if(allocated(sensor_files(0)%text))deallocate(sensor_files(0)%text)
  end if
  source_digests(0)=''
 end subroutine
end module
