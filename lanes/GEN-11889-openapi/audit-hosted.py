"""Read each served card once; retain comparison evidence, never a schema fixture."""
import hashlib
import json
import os
from pathlib import Path
import urllib.request

HERE = Path(__file__).resolve().parent
matrix = json.loads((HERE / 'live-creation_card_matrix.json').read_text())
branches = json.loads((HERE / 'live-creation_card_branches.json').read_text())
rows = []
for card in matrix['cards']:
    arguments = {'domain': 'vidsheet', 'view': 'card_schema', 'card_schema': card}
    request = urllib.request.Request('https://mcp.gen.pro/mcp', data=json.dumps({'jsonrpc': '2.0', 'id': 4, 'method': 'tools/call', 'params': {'name': 'gen_discover', 'arguments': arguments}}).encode(), headers={'User-Agent': 'gen-agent', 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'Authorization': 'Bearer ' + os.environ['GEN_MCP_BEARER_TOKEN']})
    with urllib.request.urlopen(request, timeout=35) as response:
        raw = response.read().decode()
    payload = json.loads('\n'.join(line[5:].strip() for line in raw.splitlines() if line.startswith('data:')))['result']
    result = payload.get('structuredContent', {}).get('result', {})
    owner = next(c for c in branches['cards'] if c['card_type'] == card)
    expected_models = [m['model'] for m in matrix['models'] if m['form_type'] == card]
    expected_rules = [r for r in matrix['rules'] if r['card'] == card]
    actual_models = result.get('allowed_models', [])
    hosted_branches = {b['branch_path']: b for b in result.get('branches', [])}
    branch_schemas = []
    for b in owner['branches']:
        served = hosted_branches.get(b['branch_path'])
        branch_schemas.append({'branch_path': b['branch_path'], 'model': b.get('model'), 'served': served is not None, 'schema_equal': served is not None and served.get('schema') == b['schema']})
    row = {'card': card, 'isError': payload.get('isError', False), 'contract_version': payload.get('_meta', {}).get('gen/contract_version'), 'response_sha256': hashlib.sha256(raw.encode()).hexdigest(), 'label_equal': result.get('label') == owner['label'], 'expected_models': expected_models, 'actual_models': actual_models, 'model_order_equal': expected_models == actual_models, 'models_equal': sorted(expected_models) == sorted(actual_models), 'rules_equal': result.get('rules') == expected_rules, 'branch_schemas': branch_schemas}
    rows.append(row)
    print(card, 'error' if row['isError'] else 'ok', 'models', len(expected_models), 'branches', len(branch_schemas), 'schema_differences', sum(not b['schema_equal'] for b in branch_schemas), flush=True)
(HERE / 'hosted-card-audit.json').write_text(json.dumps(rows, indent=2) + '\n')
