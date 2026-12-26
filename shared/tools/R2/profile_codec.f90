module profile_codec
 use iso_c_binding, only: c_char,c_ptr,c_double,c_null_char,c_null_ptr
 use, intrinsic :: ieee_arithmetic, only: ieee_is_finite
 implicit none
 private
 public :: profile_string,profile_number,profile_decimal
 interface
  function c_strtod(text,endptr) bind(c,name='strtod') result(value)
   import c_char,c_ptr,c_double
   character(kind=c_char),intent(in)::text(*)
   type(c_ptr),value::endptr
   real(c_double)::value
  end function
 end interface
contains
 subroutine profile_string(s,n,i,value,ok)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(inout)::i
  character(len=*),intent(out)::value
  logical,intent(out)::ok
  integer::k,c,j,d
  character(len=1)::ch
  value='';ok=.false.;k=0
  if(i<1.or.i>n.or.n>len(s))return
  if(s(i:i)/='"')return
  i=i+1
  do while(i<=n)
   ch=s(i:i);i=i+1
   if(ch=='"')then
    ! All string fields of these two profile schemas are ASCII identifiers.
    ! Explicit trailing blanks cannot be preserved in the fixed-width destination.
    ok=len_trim(value)==k
    return
   end if
   if(ch==achar(92))then
    if(i>n)return
    ch=s(i:i);i=i+1
    select case(ch)
    case('u')
     if(n-i<3)return
     c=0
     do j=1,4
      d=index('0123456789abcdef',s(i:i))-1
      if(d<0)d=index('0123456789ABCDEF',s(i:i))-1
      if(d<0)return
      c=c*16+d;i=i+1
     end do
     if(c<32.or.c>126)return
     ch=achar(c)
    case('"','/',achar(92))
     continue
    case default
     return
    end select
   end if
   if(iachar(ch)<32.or.iachar(ch)>126.or.k==len(value))return
   k=k+1;value(k:k)=ch
  end do
 end subroutine
 subroutine profile_number(s,n,i,value,ok,is_integer)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  integer,intent(inout)::i
  real(c_double),intent(out)::value
  logical,intent(out)::ok,is_integer
  integer::start,d,frac,zeros,power,sign_exp,first
  logical::nonzero
  real(c_double)::parsed
  ok=.false.;is_integer=.false.;value=0
  if(i<1.or.i>n.or.n>len(s))return
  start=i;frac=0;zeros=0;nonzero=.false.;power=0;sign_exp=1
  if(s(i:i)=='-')i=i+1
  first=i
  do while(i<=n.and.i-start<=512)
   d=index('0123456789',s(i:i))-1
   if(d<0)exit
   if(i>first.and.s(first:first)=='0')return
   nonzero=nonzero.or.d/=0;zeros=merge(zeros+1,0,d==0);i=i+1
  end do
  if(i==first)return
  if(i<=n)then
   if(s(i:i)=='.')then
    i=i+1
    do while(i<=n.and.i-start<=512)
     d=index('0123456789',s(i:i))-1
     if(d<0)exit
     frac=frac+1;nonzero=nonzero.or.d/=0;zeros=merge(zeros+1,0,d==0);i=i+1
    end do
    if(frac==0)return
   end if
  end if
  if(i<=n)then
   if(index('Ee',s(i:i))>0)then
    i=i+1
    if(i>n)return
    if(s(i:i)=='-'.or.s(i:i)=='+')then
     if(s(i:i)=='-')sign_exp=-1
     i=i+1
    end if
    first=i
    do while(i<=n.and.i-start<=512)
     d=index('0123456789',s(i:i))-1
     if(d<0)exit
     power=10*power+d
     if(power>400)return
     i=i+1
    end do
    if(i==first)return
   end if
  end if
  if(i-start>512)return
  ! Keep failure outputs neutral even when conversion returns infinity.
  parsed=c_strtod(s(start:i-1)//c_null_char,c_null_ptr)
  if(.not.ieee_is_finite(parsed))return
  if(nonzero.and.abs(parsed)<=0d0)return
  value=parsed
  is_integer=.not.nonzero.or.zeros+sign_exp*power>=frac
  ok=.true.
 end subroutine
 function profile_decimal(v) result(s)
  real(c_double),intent(in)::v
  character(len=32)::s
  ! 17 significant decimal digits round-trip a finite IEEE binary64.
  ! Use an explicit missing value rather than emitting an invented zero.
  ! Reject asterisks separately because field overflow can return success.
  character(len=32)::field
  integer::status
  s='null'
  if(.not.ieee_is_finite(v))return
  field=''
  write(field,'(ES24.16E3)',iostat=status)v
  if(status/=0)return
  if(index(field,'*')/=0.or.len_trim(field)==0)return
  s=adjustl(field)
 end function
end module
