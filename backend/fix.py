import os

def fix_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    if content.startswith('"') and content.endswith('"'):
        import ast
        try:
            content = ast.literal_eval(content)
        except Exception as e:
            print(f"Eval error on {path}: {e}")
            return
        
        with open(path, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Fixed {path}")

for r, d, files in os.walk('.'):
    for f in files:
        if f.endswith('.py'):
            fix_file(os.path.join(r, f))
