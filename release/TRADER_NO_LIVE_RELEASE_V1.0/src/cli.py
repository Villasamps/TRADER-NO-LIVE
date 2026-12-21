import argparse, json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from trader_no_live.engine import analyze_dict

p=argparse.ArgumentParser(description='TRADER NO LIVE - análise de estado ao vivo')
p.add_argument('input', help='JSON de entrada')
p.add_argument('-o','--output', help='JSON de saída')
a=p.parse_args()
result=analyze_dict(json.loads(Path(a.input).read_text(encoding='utf-8')))
out=json.dumps(result,ensure_ascii=False,indent=2)
if a.output: Path(a.output).write_text(out,encoding='utf-8')
print(out)