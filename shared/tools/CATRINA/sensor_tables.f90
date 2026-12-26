! SPDX-License-Identifier: GPL-3.0-only
module sensor_tables
 use iso_c_binding, only: c_double
 use native_io, only: add, used, json_number
 use native_model, only: real_text
 implicit none
 private
 public :: write_sensor_table
 contains
 ! Source clocks are in milliseconds. Use the original relative clock for IXO.
 ! Epoch-based log time is relative to the first recorded timestamp of the same
 ! log. Keep independently sampled acquisition and zone streams separate.
 subroutine write_sensor_table(text,field,rows)
  character(len=*),intent(in)::text
  integer,intent(in)::field
  integer,intent(out)::rows
  character(len=48)::locator
  character(len=20)::axis
  character,parameter::tab=achar(9),lf=achar(10)
  integer::i,j,k,col,first(10),last(10),pos,eol,stop_at,vcol,n
  real(c_double)::ms,origin,previous,value
  logical::ok,have_origin,complete_row
  used=0;rows=0
  if(len(text)==0)return
  locator='logs/temperature.log';axis='unix'
  select case(field)
  case(1)
   vcol=6
   if(index(text,tab//'TemperatureLog'//tab)>0)then
    locator='TemperatureLog';axis='instrument_relative'
   end if
  case(2)
   vcol=7
  case(3)
   vcol=8
   if(index(text,tab//'logs/temperature.log'//tab)==0)locator='messages.log/cover'
  case default
   return
  end select
  call add('elapsed'//tab//'temperature'//lf)
  have_origin=.false.;previous=0d0;origin=0d0
  pos=index(text,lf)+1
  do while(pos<=len(text))
   eol=index(text(pos:),lf)
   if(eol==0)then
    stop_at=len(text)
   else
    stop_at=pos+eol-2
   end if
   i=pos;pos=stop_at+2
   if(stop_at<i)cycle
   if(text(stop_at:stop_at)==achar(13))stop_at=stop_at-1
   complete_row=.false.
   do col=1,size(first)
    first(col)=i
    j=index(text(i:stop_at),tab)
    if(j==0)then
     last(col)=stop_at
     complete_row=col==size(first)
     exit
    end if
    last(col)=i+j-2;i=i+j
   end do
   if(.not.complete_row)cycle
   if(text(first(2):last(2))/=locator.or.text(first(4):last(4))/=axis)cycle
   ! Source times are nonnegative decimal milliseconds, including EDS Unix-ms
   ! values with 13 integer digits (outside the profile parser's input range).
   ms=0d0;k=first(5)
   do while(k<=last(5))
    n=iachar(text(k:k))-48
    if(n<0.or.n>9)exit
    ms=ms*10d0+n;k=k+1
   end do
   if(k==first(5).or.ms>1d15)cycle
   if(k<=last(5))then
    if(text(k:k)/='.'.or.k==last(5))cycle
    j=k;k=k+1
    do while(k<=last(5))
     n=iachar(text(k:k))-48
     if(n<0.or.n>9)exit
     ms=ms+n*10d0**(-min(k-j,308));k=k+1
    end do
    if(k<=last(5))cycle
   end if
   if(.not.have_origin)then
    if(axis=='unix')origin=ms
    have_origin=.true.
   end if
   if(ms<origin.or.ms<previous)then
    ! Preserve the complete raw clock in the original TSV. A clock reset
    ! cannot be represented by one monotonically increasing temperatureLog.
    used=0;rows=0;return
   end if
   previous=ms
   n=last(vcol)-first(vcol)+1
   if(n==0)cycle
   k=1
   call json_number(text(first(vcol):last(vcol)),n,k,value,ok,.true.)
   if(.not.ok.or.k/=n+1)cycle
   call add(trim(real_text((ms-origin)/1000d0,6))//tab//text(first(vcol):last(vcol))//lf)
   rows=rows+1
  end do
 end subroutine
end module
