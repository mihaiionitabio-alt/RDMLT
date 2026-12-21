"""Generate the jointly oriented 9PKV model-1 C-alpha backbone, using only the standard library."""
import argparse, hashlib, math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PIN="620b560fae2c08d96c59a202f62e3a6c5666ab38926350443fdb80c170ef7990"
CHAINS={"A":"A","E":"B","C":"P"}

def sub(a,b): return [x-y for x,y in zip(a,b)]
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def unit(v): return [x/math.sqrt(dot(v,v)) for x in v]
def cross(a,b): return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

def table(lines, category):
    # The pinned 9PKV coordinate and secondary-structure loops use one row per line.
    columns = [line.strip().split(".", 1)[1] for line in lines if line.startswith(category+".")]
    first = next(i for i, line in enumerate(lines) if line.strip()==category+"."+columns[-1])
    for line in lines[first+1:]:
        if line.startswith("#"):
            break
        yield dict(zip(columns, line.split(), strict=True))

def extract(cif):
    raw=cif.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=PIN: raise ValueError("Expected 9PKV mmCIF v1.1")
    lines=raw.decode().splitlines()
    rows={}
    for atom in table(lines,"_atom_site"):
        chain=atom["label_asym_id"]
        if atom["group_PDB"]!="ATOM" or chain not in CHAINS or atom["label_atom_id"]!="CA" or atom["pdbx_PDB_model_num"]!="1": continue
        assert atom["auth_asym_id"]==CHAINS[chain]
        key=(chain,int(atom["label_seq_id"]))
        rank=(-float(atom["occupancy"]),atom["label_alt_id"])
        if key not in rows or rank<rows[key][0]:
            rows[key]=(rank,[float(atom["Cartn_"+d]) for d in "xyz"],int(atom["auth_seq_id"]),
                       atom["auth_comp_id"],float(atom["B_iso_or_equiv"]))
    groups=[sorted((k[1],v[1]) for k,v in rows.items() if k[0]==chain) for chain in CHAINS]
    assert [len(g) for g in groups]==[251,88,9]
    ss={}
    for category in ("_struct_conf","_struct_sheet_range"):
        for seg in table(lines,category):
            chain=seg["beg_label_asym_id"]
            if chain not in CHAINS: continue
            assert chain==seg["end_label_asym_id"]
            kind=2 if category=="_struct_sheet_range" else {"1":1,"5":3}[seg["pdbx_PDB_helix_class"]]
            for i in range(int(seg["beg_label_seq_id"]),int(seg["end_label_seq_id"])+1):
                key=chain,i
                assert ss.get(key,kind)==kind
                ss[key]=kind
    ordered=[(chain,idx) for chain,g in zip(CHAINS,groups) for idx,_ in g]
    return groups,[rows[k][2] for k in ordered],[rows[k][3] for k in ordered],[rows[k][4] for k in ordered],[ss.get(k,0) for k in ordered]

def generate(cif,out):
    groups,author,names,bfactor,ss=extract(cif)
    peptide=[p for _,p in groups[2]]
    centre=[sum(a)/len(peptide) for a in zip(*peptide)]
    # Orient the membrane-proximal heavy-chain end towards scene +X.
    # The projected peptide end-to-end vector sets +Z. One proper rigid
    # rotation, translation and isotropic scale are shared by every chain.
    x=unit(sub(groups[0][-1][1],centre))
    axis=sub(peptide[-1],peptide[0])
    z=unit(sub(axis,[v*dot(axis,x) for v in x]))
    y=cross(z,x)
    pts=[[dot(p,axis) for axis in (x,y,z)] for g in groups for _,p in g]
    centre=[(max(v)+min(v))/2 for v in zip(*pts)]
    pts=[sub(p,centre) for p in pts]
    radius=max(math.sqrt(dot(p,p)) for p in pts)
    ids=[i for g in groups for i,_ in g]
    def array(a,step=12):
        return ", &\n".join("  "+",".join(a[i:i+step]) for i in range(0,len(a),step))
    lines=["! SPDX-License-Identifier: CC0-1.0", "! Derived from PDB 9PKV v1.1 (EMD-71704). Model 1.",
           "! Reproduce with tools/make_9pkv_backbone.py. Units: normalized scene coordinates.",
           "module pmhc_9pkv"," use iso_fortran_env, only: real64"," implicit none",
           " integer,parameter::pmhc_n=348,pmhc_first(3)=[1,252,340],pmhc_last(3)=[251,339,348]",
           f" real(real64),parameter::pmhc_radius_angstrom={radius:.10f}_real64",
           " integer,parameter::pmhc_residue(pmhc_n)=[ &",array([str(i) for i in ids])+" ]"]
    for name,values in [("pmhc_author",author),("pmhc_ss",ss)]:
        lines.extend([f" integer,parameter::{name}(pmhc_n)=[ &",array([str(i) for i in values])+" ]"])
    lines.extend([" real(real64),parameter::pmhc_biso(pmhc_n)=[ &",array([f"{b:.2f}_real64" for b in bfactor],6)+" ]"])
    lines.extend([" character(len=3),parameter::pmhc_name(pmhc_n)=[character(len=3):: &",array([repr(n) for n in names],12)+" ]"])
    index={a:i for i,a in enumerate(author[:len(groups[0])],1)}
    for nm,ids in [("pmhc_pocket_b",[7,9,24,34,45,63,66,67,70,99]),("pmhc_pocket_f",[77,80,81,84,95,123,143,146,147]),("pmhc_caliper",[69,155])]:
        lines.append(f" integer,parameter::{nm}({len(ids)})=["+",".join(str(index[a]) for a in ids)+"]")
    assert [names[index[a]-1] for a in (69,155)]==["ALA","GLN"]
    assert names[-8]==names[-1]=="LEU"
    for i,start in enumerate(range(0,len(pts),90)):
        flat=[f"{v/radius:.9f}_real64" for p in pts[start:start+90] for v in p]
        lines.extend([f" real(real64),parameter,private::part_{i}({len(flat)})=[ &",array(flat,3)+" ]"])
    lines.extend([" real(real64),parameter::pmhc_point(3,pmhc_n)=reshape([part_0,part_1,part_2,part_3],[3,pmhc_n])","end module"])
    out.write_bytes(("\n".join(lines)+"\n").encode())
    print("C-alpha counts:",[len(g) for g in groups],"radius (angstroms):",radius)
    for chain,g in zip(CHAINS,groups):
        print(chain,"gaps:",[(a[0],b[0]) for a,b in zip(g,g[1:]) if b[0]!=a[0]+1])
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("cif",nargs="?",type=Path,default=ROOT/"literature/9PKV.cif")
    p.add_argument("output",nargs="?",type=Path,default=ROOT/"fortran/pmhc_9pkv.f90")
    a=p.parse_args();generate(a.cif,a.output)
