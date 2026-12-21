! SPDX-License-Identifier: GPL-3.0-only
! Native profile parsing, ZIP-store/CRC, RDML serialization and native-package import.
module native_io
 use iso_c_binding
 use native_model

 implicit none
 integer,parameter::cap=33554432,input_cap=67108864,max_output=1073741824
 ! Package bytes for the host; grows on demand (the host reads the pointer after each export).
 integer(c_int8_t),allocatable,target,save::output(:)
 integer,save::output_size=0,name_size=0
 character(c_char),target,save::output_name(80)
 ! Export text buffer, allocated once at startup (a static buffer would be embedded in the module as blanks).
 integer,parameter::work_cap=50331648
 character(len=:),allocatable,save::work
 integer,save::used=0
 integer(c_int64_t),save::crc_table(0:255)=0
 logical,save::crc_ready=.false.
contains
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
 subroutine ensure_work()
  if(.not.allocated(work))allocate(character(len=work_cap)::work)
 end subroutine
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
 subroutine newline()
  call add(achar(10))
 end subroutine
 subroutine set_name(s)
  character(len=*),intent(in)::s
  integer::i
  name_size=min(80,len_trim(s));output_name=c_null_char
  do i=1,name_size
   output_name(i)=s(i:i)
  end do
 end subroutine
 subroutine put_byte(v)
  integer,intent(in)::v
  integer::b
  if(.not.allocated(output))call ensure_output(cap)
  if(output_size>=size(output))call ensure_output(output_size+1)
  if(output_size>=size(output))return
  b=iand(v,255);if(b>127)b=b-256
  output_size=output_size+1;output(output_size)=int(b,c_int8_t)
 end subroutine
 subroutine put_int(v,n)
  integer(c_int64_t),intent(in)::v
  integer,intent(in)::n
  integer::i
  do i=0,n-1
   call put_byte(int(iand(shiftr(v,8*i),255_c_int64_t)))
  end do
 end subroutine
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
 subroutine zip_entry(name,offset,crc,sz)
  character(len=*),intent(in)::name
  integer,intent(out)::offset,sz
  integer(c_int64_t),intent(out)::crc
  sz=used
  call zip_text(name,work,sz,offset,crc)
 end subroutine
 subroutine zip_text(name,data,sz,offset,crc)
  character(len=*),intent(in)::name,data
  integer,intent(in)::sz
  integer,intent(out)::offset
  integer(c_int64_t),intent(out)::crc
  integer::i
  offset=output_size;crc=crc_text(data,sz)
  call ensure_output(output_size+30+len_trim(name)+sz)
  call put_int(int(z'04034B50',c_int64_t),4);call put_int(20_c_int64_t,2)
  call put_int(0_c_int64_t,2);call put_int(0_c_int64_t,2);call put_int(2162688_c_int64_t,4)
  call put_int(crc,4);call put_int(int(sz,c_int64_t),4);call put_int(int(sz,c_int64_t),4)
  call put_int(int(len_trim(name),c_int64_t),2);call put_int(0_c_int64_t,2)
  
  do i=1,len_trim(name)
   call put_byte(iachar(name(i:i)))
  end do
  
  do i=1,sz
   output(output_size+i)=transfer(data(i:i),0_c_int8_t)
  end do
  output_size=output_size+sz
  
 end subroutine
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
 subroutine skip_space(s,n,i)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(inout)::i
  do while(i<=n)
   if(index(' '//achar(9)//achar(10)//achar(13),s(i:i))==0)exit
   i=i+1
  end do
 end subroutine
 subroutine json_number(s,n,i,v,ok,measurement)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(inout)::i
  real(c_double),intent(out)::v
  logical,intent(out)::ok
  logical,optional,intent(in)::measurement
  logical::exact
  integer::sg,es,expn,digits,frac,c,start,token_start
  interface
   function c_strtod(text,endptr) bind(c,name='strtod') result(value)
    import c_char,c_ptr,c_double
    character(kind=c_char),intent(in)::text(*)
    type(c_ptr),value::endptr
    real(c_double)::value
   end function
  end interface
  exact=.false.
  if(present(measurement))exact=measurement
  token_start=i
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
     frac=frac+1;if(.not.exact.and.frac>9)return
     if(.not.exact)v=v+c*10d0**(-frac)
     i=i+1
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
  if(exact)then
   ! strtod rounds the complete validated decimal once at binary64 precision.
   ! The historical profile grammar and arithmetic remain on the default path.
   v=c_strtod(s(token_start:i-1)//c_null_char,c_null_ptr)
  else
   v=sg*v*10d0**(es*expn)
  end if
  ok=ieee_is_finite(v)
 end subroutine
end module
