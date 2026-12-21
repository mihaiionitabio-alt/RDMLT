! SPDX-License-Identifier: GPL-3.0-only
! SHA-256 from the MISSY R2 native_codec module (FIPS 180-4).
module package_digest
 use iso_c_binding
 implicit none
 private
 public :: sha256_hex
 integer(c_int64_t), parameter :: m32=4294967295_c_int64_t
 integer(c_int64_t), parameter :: kk(64) = [ &
  1116352408_c_int64_t,1899447441_c_int64_t,3049323471_c_int64_t,3921009573_c_int64_t,961987163_c_int64_t, &
  1508970993_c_int64_t,2453635748_c_int64_t,2870763221_c_int64_t,3624381080_c_int64_t,310598401_c_int64_t, &
  607225278_c_int64_t,1426881987_c_int64_t,1925078388_c_int64_t,2162078206_c_int64_t,2614888103_c_int64_t, &
  3248222580_c_int64_t,3835390401_c_int64_t,4022224774_c_int64_t,264347078_c_int64_t,604807628_c_int64_t, &
  770255983_c_int64_t,1249150122_c_int64_t,1555081692_c_int64_t,1996064986_c_int64_t,2554220882_c_int64_t, &
  2821834349_c_int64_t,2952996808_c_int64_t,3210313671_c_int64_t,3336571891_c_int64_t,3584528711_c_int64_t, &
  113926993_c_int64_t,338241895_c_int64_t,666307205_c_int64_t,773529912_c_int64_t,1294757372_c_int64_t, &
  1396182291_c_int64_t,1695183700_c_int64_t,1986661051_c_int64_t,2177026350_c_int64_t,2456956037_c_int64_t, &
  2730485921_c_int64_t,2820302411_c_int64_t,3259730800_c_int64_t,3345764771_c_int64_t,3516065817_c_int64_t, &
  3600352804_c_int64_t,4094571909_c_int64_t,275423344_c_int64_t,430227734_c_int64_t,506948616_c_int64_t, &
  659060556_c_int64_t,883997877_c_int64_t,958139571_c_int64_t,1322822218_c_int64_t,1537002063_c_int64_t, &
  1747873779_c_int64_t,1955562222_c_int64_t,2024104815_c_int64_t,2227730452_c_int64_t,2361852424_c_int64_t, &
  2428436474_c_int64_t,2756734187_c_int64_t,3204031479_c_int64_t,3329325298_c_int64_t]
contains
! @nativefn NR2-M05-F0001
 integer(c_int64_t) function rotr(x,n) result(v)
  integer(c_int64_t),intent(in)::x
  integer,intent(in)::n
  v=iand(ior(shiftr(x,n),shiftl(x,32-n)),m32)
 end function
! @nativefn NR2-M05-F0002
 subroutine sha_block(w0,h)
  integer(c_int64_t),intent(in)::w0(16)
  integer(c_int64_t),intent(inout)::h(8)
  integer(c_int64_t)::w(64),a,b,c,d,e,f,g,hh,s0,s1,t1,t2,ch,mj
  integer::i
  w(1:16)=w0
  do i=17,64
   s0=ieor(ieor(rotr(w(i-15),7),rotr(w(i-15),18)),shiftr(w(i-15),3))
   s1=ieor(ieor(rotr(w(i-2),17),rotr(w(i-2),19)),shiftr(w(i-2),10))
   w(i)=iand(w(i-16)+s0+w(i-7)+s1,m32)
  end do
  a=h(1);b=h(2);c=h(3);d=h(4);e=h(5);f=h(6);g=h(7);hh=h(8)
  do i=1,64
   s1=ieor(ieor(rotr(e,6),rotr(e,11)),rotr(e,25))
   ch=ieor(iand(e,f),iand(ieor(e,m32),g))
   t1=iand(hh+s1+ch+kk(i)+w(i),m32)
   s0=ieor(ieor(rotr(a,2),rotr(a,13)),rotr(a,22))
   mj=ieor(ieor(iand(a,b),iand(a,c)),iand(b,c))
   t2=iand(s0+mj,m32)
   hh=g;g=f;f=e;e=iand(d+t1,m32);d=c;c=b;b=a;a=iand(t1+t2,m32)
  end do
  h(1)=iand(h(1)+a,m32);h(2)=iand(h(2)+b,m32);h(3)=iand(h(3)+c,m32);h(4)=iand(h(4)+d,m32)
  h(5)=iand(h(5)+e,m32);h(6)=iand(h(6)+f,m32);h(7)=iand(h(7)+g,m32);h(8)=iand(h(8)+hh,m32)
 end subroutine
! @nativefn NR2-M05-F0003
 function sha256_hex(s,n) result(hex)
  character(len=*),intent(in)::s
  integer,intent(in)::n
  character(len=64)::hex
  character(len=16),parameter::digits='0123456789abcdef'
  integer(c_int64_t)::h(8),w(16),bits
  integer(c_int64_t)::tail(128)
  integer::i,j,k,full,rest,nt,byte
  h=[1779033703_c_int64_t,3144134277_c_int64_t,1013904242_c_int64_t,2773480762_c_int64_t, &
     1359893119_c_int64_t,2600822924_c_int64_t,528734635_c_int64_t,1541459225_c_int64_t]
  full=n/64;rest=n-full*64
  do i=0,full-1
   do j=1,16
    k=i*64+(j-1)*4
    w(j)=ior(ior(shiftl(int(iachar(s(k+1:k+1)),c_int64_t),24),shiftl(int(iachar(s(k+2:k+2)),c_int64_t),16)), &
      ior(shiftl(int(iachar(s(k+3:k+3)),c_int64_t),8),int(iachar(s(k+4:k+4)),c_int64_t)))
   end do
   call sha_block(w,h)
  end do
  tail=0
  do i=1,rest
   tail(i)=iachar(s(full*64+i:full*64+i))
  end do
  tail(rest+1)=128
  nt=64;if(rest>=56)nt=128
  bits=int(n,c_int64_t)*8
  do i=0,7
   tail(nt-i)=iand(shiftr(bits,8*i),255_c_int64_t)
  end do
  do i=0,nt/64-1
   do j=1,16
    k=i*64+(j-1)*4
    w(j)=ior(ior(shiftl(tail(k+1),24),shiftl(tail(k+2),16)),ior(shiftl(tail(k+3),8),tail(k+4)))
   end do
   call sha_block(w,h)
  end do
  do i=1,8
   do j=0,7
    byte=int(iand(shiftr(h(i),28-4*j),15_c_int64_t))
    hex((i-1)*8+j+1:(i-1)*8+j+1)=digits(byte+1:byte+1)
   end do
  end do
 end function
end module
