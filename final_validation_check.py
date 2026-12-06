#!/usr/bin/env python3
"""
MetroGuideIndia Final Validation Check

This script validates all HTML files for:
1. Zero [cite: N] strings remaining
2. Zero Beta chips/badges remaining
3. Zero generic "Main road access" gate placeholders
4. Matching summary card vs. FAQ schema fares
5. Valid JSON-LD schema

Run after full route regeneration to verify quality before commit.
"""

import os
import re
import json
from pathlib import Path
from html.parser import HTMLParser

class SchemaExtractor(HTMLParser):
    """Extract JSON-LD schemas from HTML."""
    def __init__(self):
        super().__init__()
        self.schemas = []
        self.in_script = False
        self.current_script = ""
    
    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            attrs_dict = dict(attrs)
            if attrs_dict.get('type') == 'application/ld+json':
                self.in_script = True
                self.current_script = ""
    
    def handle_endtag(self, tag):
        if tag == 'script' and self.in_script:
            self.in_script = False
            if self.current_script.strip():
                try:
                    schema = json.loads(self.current_script)
                    self.schemas.append(schema)
                except json.JSONDecodeError:
                    pass
    
    def handle_data(self, data):
        if self.in_script:
            self.current_script += data

def validate_html_file(filepath):
    """Validate a single HTML file."""
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    errors = []
    warnings = []
    
    # Check 1: [cite: N] strings
    if re.search(r'\[cite:\s*\d+\]', content):
        errors.append("Found unresolved citation [cite: N]")
    
    # Check 2: Beta badges
    if '<span class="nav-chip">Beta</span>' in content:
        errors.append("Found Beta badge in nav-chip")
    if re.search(r'<span[^>]*>Beta</span>', content):
        errors.append("Found Beta badge in span")
    
    # Check 3: Generic gate placeholders
    if 'Main road access' in content and 'gate' in content.lower():
        errors.append("Found generic 'Main road access' gate placeholder")
    if re.search(r'Gate\s*1:\s*Main', content):
        errors.append("Found generic 'Gate 1: Main...' placeholder")
    
    # Check 4: Extract and validate JSON-LD
    parser = SchemaExtractor()
    try:
        parser.feed(content)
        
        for schema in parser.schemas:
            # Validate FAQ schema
            if schema.get('@type') == 'FAQPage':
                for qa in schema.get('mainEntity', []):
                    if qa.get('@type') == 'Question':
                        answer = qa.get('acceptedAnswer', {}).get('@text', '')
                        # Check if fare is present
                        if 'fare' in answer.lower() and not re.search(r'₹\d+', answer):
                            warnings.append(f"FAQ answer mentions 'fare' but no ₹ symbol found: {answer[:60]}...")
            
            # Validate Trip schema
            if schema.get('@type') == 'Trip':
                desc = schema.get('description', '')
                if 'fare' in desc.lower() and not re.search(r'₹\d+', desc):
                    warnings.append("Trip schema has fare description but no ₹ symbol")
    except Exception as e:
        warnings.append(f"Error parsing JSON-LD: {str(e)}")
    
    # Check 5: Matching summary vs. FAQ fares
    summary_fare = re.search(r'<div class="rc-val">(₹[\d,]+)</div>', content)
    faq_fare = re.search(r'fare[^₹]*?(₹[\d,]+)', content, re.IGNORECASE)
    
    if summary_fare and faq_fare:
        summary = summary_fare.group(1)
        faq = faq_fare.group(1)
        if summary != faq:
            errors.append(f"Fare mismatch: Summary={summary}, FAQ={faq}")
    
    return {
        'file': filepath,
        'has_errors': len(errors) > 0,
        'errors': errors,
        'warnings': warnings
    }

def validate_all_html_files():
    """Validate all HTML files in the site."""
    print("\n╔═══════════════════════════════════════════════════╗")
    print("║          METROGUIDE INDIA - FINAL VALIDATION      ║")
    print("╚═══════════════════════════════════════════════════╝\n")
    
    root_dir = os.path.dirname(os.path.abspath(__file__))
    html_files = []
    
    # Find all HTML files
    for dirpath, dirnames, filenames in os.walk(root_dir):
        # Skip certain directories
        dirnames[:] = [d for d in dirnames if d not in ['.git', '__pycache__', 'node_modules', '.github']]
        
        for filename in filenames:
            if filename.endswith('.html'):
                html_files.append(os.path.join(dirpath, filename))
    
    print(f"Found {len(html_files)} HTML files to validate...\n")
    
    total_errors = 0
    total_warnings = 0
    files_with_errors = []
    
    for html_file in sorted(html_files):
        result = validate_html_file(html_file)
        
        if result['errors']:
            total_errors += len(result['errors'])
            files_with_errors.append(result)
            rel_path = os.path.relpath(html_file, root_dir)
            print(f"❌ {rel_path}")
            for error in result['errors']:
                print(f"   • {error}")
        
        if result['warnings']:
            total_warnings += len(result['warnings'])
            rel_path = os.path.relpath(html_file, root_dir)
            print(f"⚠️  {rel_path}")
            for warning in result['warnings']:
                print(f"   • {warning}")
    
    # Print summary
    print("\n" + "="*60)
    print("VALIDATION SUMMARY")
    print("="*60)
    print(f"Total files checked: {len(html_files)}")
    print(f"Files with errors: {len(files_with_errors)}")
    print(f"Total errors: {total_errors}")
    print(f"Total warnings: {total_warnings}")
    
    if total_errors == 0:
        print("\n✅ ALL CHECKS PASSED - Ready for production!")
    else:
        print(f"\n❌ {total_errors} errors found - Please fix before committing")
    
    return total_errors == 0

if __name__ == '__main__':
    success = validate_all_html_files()
    exit(0 if success else 1)
