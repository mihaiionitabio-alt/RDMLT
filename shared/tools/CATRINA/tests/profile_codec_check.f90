program profile_codec_check
 use profile_codec, only: profile_decimal,profile_number
 use iso_c_binding, only: c_double
 use iso_fortran_env, only: int64
 use ieee_arithmetic
 implicit none
 real(c_double),parameter::one=1.0_c_double
 real(c_double)::samples(10),v
 integer::k,status
 character(32)::reference,actual
 ! Exercise signed zeros, spacing boundaries and exponent extremes.
 samples=[0d0,-0d0,0.1d0,nearest(one,-one),one,nearest(one,one), &
          nearest(0d0,one),tiny(one),huge(one),-huge(one)]
 do k=1,size(samples)
  v=samples(k)
  write(reference,'(ES24.16E3)',iostat=status)v
  if(status/=0)error stop 'reference format'
  actual=profile_decimal(v)
  if(actual/=adjustl(reference))error stop 'changed wire format'
  call check_token(trim(actual),v)
 end do
 if(profile_decimal(ieee_value(one,ieee_quiet_nan))/='null')error stop 'NaN'
 if(profile_decimal(ieee_value(one,ieee_positive_inf))/='null')error stop 'infinity'
 call check_token('1.'//repeat('0',510),one)
 call check_token('1.'//repeat('0',511))
 call check_token('01')
 call check_token('1e+')
 call check_token('1e309')
 call check_token('1e-400')
contains
 subroutine check_token(token,expected)
  character(*),intent(in)::token
  real(c_double),intent(in),optional::expected
  real(c_double)::parsed
  integer::i
  logical::ok,is_integer
  i=1
  call profile_number(token,len(token),i,parsed,ok,is_integer)
  if(present(expected))then
   if(.not.ok.or.i/=len(token)+1)error stop 'rejected finite token'
   if(transfer(parsed,0_int64)/=transfer(expected,0_int64))error stop 'lost precision'
  else
   if(ok.or..not.ieee_is_finite(parsed))error stop 'invalid numeric token'
   if(abs(parsed)>0d0.or.is_integer)error stop 'stale failure output'
  end if
 end subroutine
end program
