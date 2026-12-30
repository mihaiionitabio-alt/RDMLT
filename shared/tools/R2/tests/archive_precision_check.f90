! SPDX-License-Identifier: GPL-3.0-only
program archive_precision_check
 use native_io
 implicit none
 type(run_t),save::sample
 character(len=:),allocatable::v1,v2,v3,ext
 character(len=1),parameter::lf=achar(10)
 character(len=*),parameter::head='7 0 1 11 1 2 30000 150 0 0 0 0'
 character(len=*),parameter::scenario='1 45 7000 0 0 0 0 0', wells='1 1 1 1 1 1 1'
 real(c_double)::values(8)
 integer::i
 call ensure_work()
 v1='MISSY-NATIVE-1'//lf//head//lf
 v2='MISSY-NATIVE-2'//lf//head//lf//scenario//lf//wells//lf
 v3='MISSY-NATIVE-3'//lf//head//lf//scenario//lf//'1 0 2'//lf//wells//lf
 call import_record(v1,len(v1))
 call import_record(v2,len(v2))
 call import_record(v3,len(v3))
 if(nh/=3)error stop 'legacy import'
 sample=history(3)
 if(needs_exact_inputs(sample))error stop 'ordinary values'
 message=''
 call write_record(sample)
 if(work(:used)/=v3.or.len_trim(message)>0)error stop 'ordinary v3 bytes'
 sample%mix=[4d-10,1.6d-9]
 sample%params(1)=7.0000000004d0
 call write_record(sample)
 if(work(:used)/=v3.or.message/=precision_note)error stop 'standalone v3 precision warning'
 ext=exact_start//sha256_hex(v3,len(v3))//exact_values//'4e-10,1.6e-9,7.0000000004,0,0,0,0,0]}}'
 call import_record(v3,len(v3),ext)
 if(nh/=4)error stop 'exact extension'
 if(native_record_inputs(4,values)/=1)error stop 'record query'
 if(any(abs(values-[sample%mix,sample%params])>0d0))error stop 'binary64 round trip'
 call import_record(v1,len(v1),ext)
 call import_record(v2,len(v2),ext)
 call import_record(v3,len(v3),ext(:len(ext)-1))
 i=index(ext,'7.000')
 ext(i:i)='8'
 call import_record(v3,len(v3),ext)
 if(nh/=4)error stop 'unexpected history change'
 if(native_record_inputs(4,values)/=1)error stop 'lost record'
 if(any(abs(values-[sample%mix,sample%params])>0d0))error stop 'record overwritten'
 print *, 'PASS legacy v1-v3, v3 bytes, standalone warning, exact inputs and atomic rejection'
end program
