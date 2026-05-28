import os
import json
import glob

brain_dir = r'C:\Users\agudewill\.gemini\antigravity\brain'
transcripts = glob.glob(os.path.join(brain_dir, '*', '.system_generated', 'logs', 'transcript.jsonl'))

files = {}
for t in transcripts:
    try:
        with open(t, 'r', encoding='utf-8') as f:
            for line in f:
                try: data = json.loads(line)
                except: continue
                if 'tool_calls' in data:
                    for tc in data['tool_calls']:
                        name = tc.get('name', '')
                        if name.endswith('write_to_file'):
                            args = tc.get('args', {})
                            if isinstance(args, str):
                                try: args = json.loads(args)
                                except: pass
                            if 'TargetFile' in args and 'CodeContent' in args:
                                path = args['TargetFile'].strip('\"')
                                if path.endswith('.py'):
                                    files[path] = args['CodeContent']
                        elif name.endswith('replace_file_content'):
                            args = tc.get('args', {})
                            if isinstance(args, str):
                                try: args = json.loads(args)
                                except: pass
                            path = args.get('TargetFile', '').strip('\"')
                            if path in files:
                                target = args.get('TargetContent', '')
                                replacement = args.get('ReplacementContent', '')
                                files[path] = files[path].replace(target, replacement)
                        elif name.endswith('multi_replace_file_content'):
                            args = tc.get('args', {})
                            if isinstance(args, str):
                                try: args = json.loads(args)
                                except: pass
                            path = args.get('TargetFile', '').strip('\"')
                            if path in files:
                                chunks = args.get('ReplacementChunks', [])
                                if isinstance(chunks, str):
                                    try: chunks = json.loads(chunks)
                                    except: chunks = []
                                for chunk in chunks:
                                    target = chunk.get('TargetContent', '')
                                    replacement = chunk.get('ReplacementContent', '')
                                    files[path] = files[path].replace(target, replacement)
    except Exception as e:
        print(f"Error in {t}: {e}")

count = 0
for p, c in files.items():
    if 'pv-geodata-app' in p:
        try:
            if not os.path.exists(p) or os.path.getsize(p) == 0:
                print(f'Restoring missing file {p}')
                os.makedirs(os.path.dirname(p), exist_ok=True)
                c_fixed = c.replace('from backend.', 'from ')
                with open(p, 'w', encoding='utf-8') as f:
                    f.write(c_fixed)
                count += 1
        except Exception as e:
            print(f'Error writing {p}: {e}')
print(f'Restored {count} additional files')
