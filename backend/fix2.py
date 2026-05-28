import os
import json

for root, _, files in os.walk('.'):
    for f in files:
        if f.endswith('.py'):
            p = os.path.join(root, f)
            with open(p, 'r', encoding='utf-8') as file_obj:
                content = file_obj.read().strip()
            
            if r'
' in content:
                try:
                    # If it's a JSON string, try to parse it
                    if content.startswith('"') and content.endswith('"'):
                        fixed = json.loads(content)
                    else:
                        # Otherwise, try to decode string escapes
                        fixed = bytes(content, "utf-8").decode("unicode_escape")
                        
                    # Also strip any leading/trailing quotes if it accidentally wrapped them
                    if fixed.startswith('"') and fixed.endswith('"') and len(fixed) > 1:
                        if r'
' in fixed:
                             pass # it might be a docstring
                    
                    with open(p, 'w', encoding='utf-8') as file_obj:
                        file_obj.write(fixed)
                    print(f"Fixed {p}")
                except Exception as e:
                    print(f"Failed to fix {p}: {e}")