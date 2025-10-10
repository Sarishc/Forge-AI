#!/usr/bin/env python3
import re
import glob
import os

def fix_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()
    
    original = content
    
    # Fix fastify.authenticate
    content = re.sub(
        r'fastify\.authenticate',
        'async (request: any, reply: any) => await fastify.authenticate(request, reply)',
        content
    )
    
    # Fix fastify.authorize with parameters
    content = re.sub(
        r'fastify\.authorize\(\[(.*?)\]\)',
        r'(request: any, reply: any) => fastify.authorize([\1])(request, reply)',
        content
    )
    
    # Fix fastify.scopeToTenant
    content = re.sub(
        r'fastify\.scopeToTenant\(\)',
        '(request: any, reply: any) => fastify.scopeToTenant()(request, reply)',
        content
    )
    
    if content != original:
        with open(filepath, 'w') as f:
            f.write(content)
        print(f"Fixed: {filepath}")
        return True
    return False

# Fix all route files
routes_dir = '/Users/sarish/Downloads/Forge-AI/apps/api/src/routes'
files = glob.glob(os.path.join(routes_dir, '*.ts'))

fixed_count = 0
for filepath in files:
    if fix_file(filepath):
        fixed_count += 1

print(f"\nFixed {fixed_count} files")

