/* Exhaustively bound gaps between uniform values <= 1/2 for the R2 generator.
   Unsigned 32-bit multiplication is modulo 2^32, as in r2_math.mul32.
   The odd increment visits every 32-bit state from every integer seed. */
#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
int main(void) {
    uint32_t state=0, gap=0, maximum=0, initial=0;
    int seen=0;
    const uint64_t period=UINT64_C(1)<<32;
    for(uint64_t i=0;i<period;i++) {
        state+=UINT32_C(1831565813);
        uint32_t t=(state^(state>>15))*(state|1u);
        t^=t+(t^(t>>7))*(t|61u);
        if((t^(t>>14))>UINT32_C(2147483648)) {
            gap++;
        } else {
            if(!seen)initial=gap;
            seen=1;
            if(gap>maximum)maximum=gap;
            gap=0;
        }
    }
    if(initial+gap>maximum)maximum=initial+gap;
    printf("states=%" PRIu64 " max consecutive >0.5 = %" PRIu32 ", max draws for 73 halvings = %" PRIu32 "\n",
           period,maximum,73*(maximum+1));
    return seen && maximum==30 ? 0 : 1;
}