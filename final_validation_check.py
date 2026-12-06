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
    if re.search(r'Gate\s*1\s*—?\s*Main\s*Road', content, re.I):
        errors.append("Found generic 'Gate 1 — Main Road' placeholder")
    if 'Local Market · Residential Colony' in content:
        errors.append("Found generic 'Local Market · Residential Colony' placeholder")
    if 'Main road access' in content:
        errors.append("Found generic 'Main road access' placeholder")
    
    # Check 4: Duplicate sections
    mgi_exit_count = len(re.findall(r'<div class="mgi-exit-card"', content))
    if mgi_exit_count > 1:
        errors.append(f"Found {mgi_exit_count} .mgi-exit-card blocks (should be ≤ 1)")
    
    mgi_peak_count = len(re.findall(r'<div class="mgi-peak-section"', content))
    if mgi_peak_count > 1:
        errors.append(f"Found {mgi_peak_count} .mgi-peak-section blocks (should be 1)")
    
    mgi_route_seq_count = len(re.findall(r'<!-- MGI_ROUTE_SEQUENCE_START -->', content))
    if mgi_route_seq_count > 1:
        errors.append(f"Found {mgi_route_seq_count} MGI_ROUTE_SEQUENCE markers (should be 1)")
    
    # Check 5: Duplicate "Yellow Line — Station Sequence" / "Stops & Line: N/A"
    if content.count('Yellow Line — Station Sequence') > 1:
        errors.append("Found duplicate 'Yellow Line — Station Sequence' blocks")
    if 'Stops & Line: N/A' in content:
        errors.append("Found generic 'Stops & Line: N/A' metric card (should not appear)")
    
    # Check 6: Extract and validate JSON-LD
    parser = SchemaExtractor()
    try:
        parser.feed(content)
        
        # Count FAQ and Trip schemas
        faq_count = sum(1 for s in parser.schemas if s.get('@type') == 'FAQPage')
        trip_count = sum(1 for s in parser.schemas if s.get('@type') == 'Trip')
        
        if faq_count > 1:
            errors.append(f"Found {faq_count} FAQPage schemas (should be 1)")
        if trip_count > 1:
            errors.append(f"Found {trip_count} Trip schemas (should be 1)")
        
        for schema in parser.schemas:
            # Validate FAQ schema
            if schema.get('@type') == 'FAQPage':
                for qa in schema.get('mainEntity', []):
                    if qa.get('@type') == 'Question':
                        answer = qa.get('acceptedAnswer', {}).get('text', '')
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
    
    # Check 7: Matching summary vs. FAQ fares
    summary_fare = re.search(r'<div class="rc-val">(₹[\d,]+)</div>', content)
    faq_fare = re.search(r'What is the metro fare.*?\n.*?".*?(₹\d+)', content, re.DOTALL | re.I)
    
    if summary_fare and faq_fare:
        summary = summary_fare.group(1)
        faq = faq_fare.group(1)
        # Extract just numbers for comparison
        summary_num = re.search(r'\d+', summary)
        faq_num = re.search(r'\d+', faq)
        if summary_num and faq_num and summary_num.group(0) != faq_num.group(0):
            errors.append(f"Fare mismatch: Summary={summary}, FAQ={faq}")
    
    # Check 8: Verify metro time is used in road comparison (not 30 mins default)
    if re.search(r'Delhi Metro.*?30\s+min', content, re.I) and 'mgi-road-vs-metro' in content:
        warnings.append("Road vs Metro comparison may be using default 30 mins instead of actual time")
    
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
