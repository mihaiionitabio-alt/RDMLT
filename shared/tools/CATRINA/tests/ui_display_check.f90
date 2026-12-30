program ui_display_check
 use, intrinsic :: iso_c_binding, only: c_double
 use native_model, only: integer_text,real_text
 use, intrinsic :: ieee_arithmetic, only: ieee_value,ieee_quiet_nan
 use therapy_model, only: therapy_run,tmessage
 use therapy_io, only: therapy_write_rdml,measurement_text
 use sensor_tables, only: write_sensor_table
 use native_io, only: work, used,output_size
 use native_ui, only: index_display, mmss, rail_key, home_card, nb, buttons, blabel, purple
 implicit none
 character(len=1), parameter :: tab=achar(9), lf=achar(10)
 character(len=*), parameter :: first_nine='s'//tab//'TemperatureLog'//tab//'z'//tab//'instrument_relative'//tab// &
   '1000'//tab//'12.5'//tab//'0'//tab//'0'//tab//'0'
 integer :: status, lowest, rows
 character(len=32) :: reference
 real(c_double) :: missing
 type(therapy_run), save :: trial
 lowest=-huge(lowest)-1
 write(reference,'(i0)',iostat=status)lowest
 if(status/=0)error stop 'independent integer formatting failed'
 if(integer_text(lowest)/=reference)error stop 'minimum signed integer'
 write(reference,'(i0)',iostat=status)huge(lowest)
 if(status/=0)error stop 'independent integer formatting failed'
 if(integer_text(huge(lowest))/=reference)error stop 'maximum signed integer'
 if(integer_text(-1)/='-1'.or.integer_text(0)/='0'.or.integer_text(1)/='1')error stop 'integers around zero'
 if(mmss(-1)/='--:--'.or.mmss(0)/='0:00'.or.mmss(61)/='1:01')error stop 'clock at rollover'
 if(trim(index_display(1.0e-9_c_double))/='1.0000E-009')error stop 'small index'
 if(trim(index_display(1.0e6_c_double))/='1.0000E+006')error stop 'large index'
 if(real_text(2.0_c_double**63,0)/='NA')error stop 'display integer overflow'
 if(real_text(2.0_c_double**63/100,2)/='NA')error stop 'scaled display integer overflow'
 if(real_text(123.25_c_double,2)/='123.25')error stop 'ordinary decimal'
 missing=ieee_value(0.0_c_double,ieee_quiet_nan)
 if(real_text(missing,2)/='NA')error stop 'missing display'
 if(trim(measurement_text(-1.25_c_double))/='-1.2500000000000000E+000')error stop 'negative measurement'
 if(index(measurement_text(1.0e-40_c_double),'0.'//repeat('0',38))/=1)error stop 'small positive notation'
 ! A failed export must hide stale bytes and must not poison the next export.
 trial%nm=1;trial%virtual=0;trial%sample(1)='sim';trial%target(1)='sample'
 trial%source_type(1)='toi'
 trial%role(1)=0;trial%npnt(1)=1;trial%cq(1)=0;trial%x(1,1)=1;trial%y(1,1)=missing
 output_size=99
 call therapy_write_rdml(trial)
 if(used/=0.or.output_size/=0.or.index(tmessage,'Export stopped')/=1)error stop 'bad export exposed'
 trial%y(1,1)=1.25_c_double
 call therapy_write_rdml(trial)
 if(used<=0)error stop 'valid export blocked'
 if(index(work(1:used),'<fluor>1.2500000000000000E+000</fluor>')==0)error stop 'valid export changed'
 ! Exhaust the action registry. A refused card must preserve the previous action and label.
 nb=size(buttons,2)
 blabel(nb)='previous control'
 buttons(2,nb)=42
 call rail_key(1004,'new','INPUT','Load',10,300,purple,.true.)
 call home_card(1009,'new','simulated',1,10,10,300,.true.,purple,2)
 if(nb/=size(buttons,2).or.blabel(nb)/='previous control'.or.buttons(2,nb)/=42)error stop 'registration at capacity'
 ! The decoder accepts exactly ten tab-separated fields. Nine and eleven must be skipped.
 call write_sensor_table('header'//lf//first_nine//lf//first_nine//tab//'ok'//lf//first_nine//tab//'ok'//tab//'extra'//lf,1,rows)
 if(rows/=1)error stop 'expected one ten-field sensor row'
 if(index(work(1:used),'1.000000'//tab//'12.5'//lf)==0)error stop 'relative second or original sensor value changed'
 print '(a)','PASS decimal boundaries, failed export recovery, integer range, clock, index display, full action registry and ten-field sensor telemetry'
end program ui_display_check
