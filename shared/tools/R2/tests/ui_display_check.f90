program ui_display_check
 use, intrinsic :: iso_c_binding, only: c_double
 use, intrinsic :: ieee_arithmetic, only: ieee_value, ieee_positive_inf, ieee_quiet_nan
 use native_anim, only: num
 use native_model, only: integer_text,real_text
 use native_ui, only: two_digits,clock_text,buttons,blabel,nb,home_card,purple,native_event,native_console_location,page
 implicit none
 integer :: lo,stat
 character(32) :: reference
 lo=not(huge(0))
 write(reference,'(i0)',iostat=stat)lo
 if(stat/=0)error stop 'independent minimum oracle failed'
 if(integer_text(lo)/=reference)error stop 'negative end of signed range'
 write(reference,'(i0)',iostat=stat)huge(lo)
 if(stat/=0)error stop 'independent maximum oracle failed'
 if(integer_text(huge(lo))/=reference)error stop 'positive end of signed range'
 if(integer_text(-1)/='-1'.or.integer_text(0)/='0'.or.integer_text(1)/='1')error stop 'zero and neighbours'
 if(real_text(3000000.125d0,3)/='3000000.125')error stop 'positive large display'
 if(real_text(-3000000.125d0,3)/='-3000000.125')error stop 'negative large display'
 if(real_text(0.125d0,2)/='0.13'.or.real_text(2.0d0,0)/='2')error stop 'normal rounding'
 if(real_text(2d0,10)/='NA'.or.real_text(1d0,-1)/='NA')error stop 'bad precision'
 if(real_text(2.0d0**63,0)/='NA'.or.real_text(huge(1d0),9)/='NA')error stop 'outside representable range'
 if(real_text(ieee_value(0d0,ieee_positive_inf),3)/='NA')error stop 'infinity'
 if(real_text(ieee_value(0d0,ieee_quiet_nan),3)/='NA')error stop 'quiet NaN'
 if(num(-0.004d0,2)/='0.00'.or.num(-0.125d0,2)/='-0.13')error stop 'animation signs and rounding'
 if(num(1.0d14,1)/='NA'.or.num(1d0,10)/='NA')error stop 'animation field and precision bounds'
 if(num(ieee_value(0d0,ieee_quiet_nan),2)/='NA')error stop 'nonfinite animation value'
 if(two_digits(-1)/='--'.or.two_digits(100)/='--'.or.two_digits(99)/='99')error stop 'digit bounds'
 if(clock_text(0d0,.false.)/='0:00'.or.clock_text(59d0,.false.)/='0:59')error stop 'seconds'
 if(clock_text(60d0,.false.)/='1:00'.or.clock_text(3599d0,.false.)/='59:59')error stop 'minutes'
 if(clock_text(3600d0,.true.)/='1:00:00')error stop 'hour rollover'
 nb=size(buttons,2)
 blabel(nb)='previous'
 call home_card(3,'ignored','detail',3,20,20,300,.true.,purple)
 if(nb/=size(buttons,2).or.blabel(nb)/='previous')error stop 'card registration at capacity'
 page=6
 call native_event(4,0.0_c_double,0.0_c_double,112)
 if(native_console_location()/=2)error stop 'F1 changed scenario page'
 call native_event(4,63.0_c_double,0.0_c_double,191)
 if(native_console_location()/=2)error stop 'question mark changed scenario page'
 call native_event(4,0.0_c_double,0.0_c_double,27)
 if(native_console_location()/=1)error stop 'then return home'
 print '(a)','PASS integer and decimal range, clock, full registry, help and Escape'
end program ui_display_check
