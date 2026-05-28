"import json
import os
import sys

sys.stdout.reconfigure(encoding='utf-8')

transcript_parent = r'C:\Users\agudewill\.gemini\antigravity\brain\5e59118b-d1e0-43d4-9f6c-7f199100007c\.system_generated\logs\transcript.jsonl'
transcript_self = r'C:\Users\agudewill\.gemini\antigravity\brain\496f721f-5cc9-4a81-933e-4a7bac97dd85\.system_generated\logs\transcript.jsonl'

files = {}

def process(file):
    try:
        with open(file, 'r', encoding='utf-8') as f:
            for line in f:
                try:
                    data = json.loads(line)
                except:
                    continue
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
                        elif name.endswith('multi_
<truncated 3080 bytes>