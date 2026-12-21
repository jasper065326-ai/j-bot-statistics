"""Reproducible cross-checks for the browser statistics engine against SciPy.
Run from repo root: python tests/test_statistics_v1.py
Requires Node.js, NumPy and SciPy.
"""
import json
import pathlib
import re
import subprocess
import numpy as np
from scipy import stats

root = pathlib.Path(__file__).resolve().parent
if not (root / "index.html").exists():
    root = root.parent
html = (root / "index.html").read_text(encoding="utf-8")
engine = re.search(r'<script id="engine">(.*?)</script>', html, re.S).group(1)
rng = np.random.default_rng(20261221)
cases = []
expected = []
def add(method, args, target, keys=None):
    cases.append([method, args])
    expected.append((method, target, keys))
for _ in range(12):
    a = rng.normal(2, 1.1, 20).tolist()
    b = rng.normal(2.3, 1.5, 23).tolist()
    c = rng.normal(2.6, .9, 17).tolist()
    x = rng.normal(0, 1, 20).tolist()
    y = (np.array(x)*.7+rng.normal(0,.7,20)).tolist()
    z = float(rng.normal())
    n = int(rng.integers(4,100))
    k = int(rng.integers(0,n+1))
    p = float(rng.uniform(.1,.9))
    mu = float(rng.normal(2,1))
    table=rng.integers(10,50,size=(3,3)).tolist()
    add("normalCDF",[z],float(stats.norm.cdf(z)))
    add("binom",[n,k,p],float(stats.binom.pmf(k,n,p)))
    d=stats.describe(a)
    add("desc",[a],[d.mean,d.variance,np.median(a),np.quantile(a,.25),np.quantile(a,.75)],["mean","variance","median","q1","q3"])
    reg=stats.linregress(x,y)
    add("regression",[x,y],[reg.rvalue,reg.slope,reg.intercept,reg.pvalue],["r","slope","intercept","p"])
    t=stats.ttest_1samp(a,mu); ci=t.confidence_interval(.95)
    add("one",[a,mu,.05],[t.statistic,t.df,t.pvalue,ci.low,ci.high],["t","df","p","low","high"])
    t=stats.ttest_ind(a,b,equal_var=False); ci=t.confidence_interval(.95)
    add("welch",[a,b,.05],[t.statistic,t.df,t.pvalue,ci.low,ci.high],["t","df","p","low","high"])
    f=stats.f_oneway(a,b,c)
    add("anova",[[a,b,c]],[f.statistic,f.pvalue],["f","p"])
    chi=stats.chi2_contingency(table,correction=False)
    add("chi",[table],[chi.statistic,chi.dof,chi.pvalue],["stat","df","p"])
program=engine+"\nconst c="+json.dumps(cases)+"; console.log(JSON.stringify(c.map(([m,a])=>S[m](...a))));"
actual=json.loads(subprocess.run(["node","-"],input=program,text=True,capture_output=True,check=True).stdout)
for i,(method,target,keys) in enumerate(expected):
    got=actual[i] if keys is None else [actual[i][key] for key in keys]
    np.testing.assert_allclose(got,target,rtol=1e-8,atol=1e-10,err_msg=f"{method} case {i+1}")
print(f"PASS: {len(cases)} seeded numeric cross-checks against SciPy.")
