module native_model
 use iso_c_binding
 use, intrinsic::ieee_arithmetic
 implicit none
 character(len=180)::message=""
 contains
 function integer_text(v) result(s)
  integer, intent(in) :: v
  character(len=32) :: s
  character(len=32) :: rev
  integer :: q,n,k,d
  ! Convert one signed digit at a time. ABS of the most-negative whole integer overflows.
  q=v;n=0;s='';rev=''
  do k=1,len(rev)-1
   n=k
   d=abs(mod(q,10))
   rev(n:n)=achar(iachar('0')+d)
   q=q/10
   if(q==0)exit
  end do
  k=1;if(v<0)then
   s(1:1)='-';k=2
  end if
  do q=n,1,-1
   s(k:k)=rev(q:q);k=k+1
  end do
 end function
 function real_text(v,decimals) result(s)
  real(c_double),intent(in)::v
  integer,intent(in)::decimals
  character(len=40)::s
  character(len=32)::a,b
  integer(c_int64_t)::q,scale,rem,whole
  real(c_double)::scaled
  integer::j,k,digit
  s='NA';if(.not.ieee_is_finite(v))return
  if(decimals<0.or.decimals>9)return
  scale=10_c_int64_t**decimals
  ! Binary64 rounds the int64 maximum up to 2**63. Exclude that boundary.
  if(abs(v)>=real(huge(q),c_double)/real(scale,c_double))return
  scaled=abs(v)*real(scale,c_double)
  if(scaled>=real(huge(q),c_double))return
  q=nint(scaled,kind=c_int64_t)
  whole=q/scale;a=''
  do k=len(a),1,-1
   digit=int(mod(whole,10_c_int64_t));a(k:k)=achar(48+digit)
   whole=whole/10;if(whole==0)exit
  end do
  a=adjustl(a);s=trim(a)
  if(decimals>0)then
   b='';rem=mod(q,scale)
   do j=decimals,1,-1
    b(j:j)=achar(48+int(mod(rem,10_c_int64_t)));rem=rem/10
   end do
   s=trim(a)//'.'//b(1:decimals)
  end if
  if(v<0)s='-'//trim(s)
 end function
end module
