program variation_check
 use iso_fortran_env, only: real64
 use, intrinsic :: ieee_arithmetic, only: ieee_value, ieee_quiet_nan, ieee_positive_inf
 use r2_math, only: rng_poisson
 use native_model, only: specimen_offset
 implicit none
 integer :: seed,extract,rep,count
 real(real64) :: offsets(6),pool,between,means(500),average
 real(real64) :: state,value
 state=42
 value=rng_poisson(state,ieee_value(0d0,ieee_quiet_nan))
 if(abs(value)>0.or.abs(state-42)>0)error stop 'NaN Poisson mean'
 value=rng_poisson(state,ieee_value(0d0,ieee_positive_inf))
 if(abs(value)>0.or.abs(state-42)>0)error stop 'infinite Poisson mean'
 value=rng_poisson(state,1d30)
 if(.not.(value>0.99999d30.and.value<1.00001d30))error stop 'large representable Poisson sample'
 pool=0;count=0;means=0
 do seed=1,size(means)
  do extract=1,3
   do rep=1,size(offsets)
    offsets(rep)=specimen_offset(seed,extract,rep,1)
    if(abs(offsets(rep)-specimen_offset(seed,extract,rep,1))>0)error stop 'repeatability'
   end do
   average=sum(offsets)/size(offsets)
   pool=pool+sum((offsets-average)**2);count=count+size(offsets)-1
   means(seed)=means(seed)+average/3
  end do
 end do
 pool=sqrt(pool/count)
 between=sqrt(sum((means-sum(means)/size(means))**2)/(size(means)-1))
 print '(A,F8.5,A,F8.5,A,I0)', 'Within extraction SD ',pool,' between specimen runs SD ',between,' residual df ',count
 if(abs(pool-sqrt(.065_real64**2+.045_real64**2))>.010_real64)error stop 'within extraction'
 if(between<.31_real64.or.between>.46_real64)error stop 'between specimen runs'
end program
