program cq_variation_check
 use therapy_model, only: real64,cq_variation,tr,active,calculate_cq,group_stats
 use literature_demos, only: start_literature_demo
 implicit none
 integer :: i,j,n,total,w
 real(real64) :: low(6),late(6),avg,ss,tt,samp,base(5),spread(5),replay(5)
 ss=0;tt=0;samp=0
 do i=1,2000
  do j=1,6
   low(j)=cq_variation(300+i,1,1,1,j,1,25.0_real64)
   late(j)=cq_variation(300+i,1,1,1,j,1,38.0_real64)
  end do
  avg=sum(low)/6;samp=samp+avg**2
  ss=ss+sum((low-avg)**2);tt=tt+sum((late-sum(late)/6)**2)
 end do
 ss=sqrt(ss/10000);tt=sqrt(tt/10000);samp=sqrt(samp/2000)
 print *, 'Pooled early/late within-sample SD and early mean RMS (cycles)',ss,tt,samp
 if(abs(ss-hypot(.06_real64,.075_real64))>.009_real64)error stop 1
 if(abs(tt-hypot(.06_real64,.225_real64))>.023_real64)error stop 2
 if(abs(samp-sqrt(.32_real64**2+.16_real64**2+.20_real64**2+ss**2/6))>.04_real64)error stop 3
 do i=1,2
  active=.false.
  call start_literature_demo(1)
  if(index(tr%source,'hierarchical Cq v1')==0)error stop 4
  tr%ncy=tr%p%cycles;tr%npnt=tr%ncy
  call calculate_cq(tr)
  do j=1,5
   call group_stats(tr,j,2,base(j),spread(j),n,total)
   if(n/=3.or.total/=3)error stop 5
  end do
  if(i==1)replay=base
 end do
 if(maxval(abs(replay-base))>1.e-12_real64)error stop 6
 if(maxval(base)-minval(base)<.1_real64.or.maxval(spread)-minval(spread)<.01_real64)error stop 7
 print *, 'Preset reference mean Cq:',base
 print *, 'Preset reference SD:',spread
 active=.false.
 call start_literature_demo(4)
 tr%ncy=tr%p%cycles;tr%npnt=tr%ncy
 call calculate_cq(tr)
 do w=1,tr%nm
  if(tr%role(w)==4.and.tr%cq(w)<=0)error stop 8
  if((tr%role(w)==1.or.tr%role(w)==2).and.tr%cq(w)>0)error stop 9
 end do
end program
