#!/usr/bin/env python3
"""
LaTeX compilation worker.
Listens to Redis queue for compilation jobs.
"""

import json
import os
import subprocess
import tempfile
import shutil
import redis
from pathlib import Path

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/1")
OUTPUT_DIR = "/output"

def compile_latex(job: dict) -> dict:
    """Compile LaTeX files and return result."""
    project_id = job["project_id"]
    files = job["files"]
    main_file = job.get("main_file", "main.tex")
    
    with tempfile.TemporaryDirectory() as tmpdir:
        # Write files
        for f in files:
            file_path = os.path.join(tmpdir, f["name"])
            os.makedirs(os.path.dirname(file_path), exist_ok=True)
            with open(file_path, "w", encoding="utf-8") as fp:
                fp.write(f["content"])
        
        main_path = os.path.join(tmpdir, main_file)
        
        if not os.path.exists(main_path):
            return {
                "success": False,
                "error": f"Main file '{main_file}' not found",
            }
        
        try:
            # Run latexmk for automatic dependency resolution
            result = subprocess.run(
                [
                    "latexmk",
                    "-pdf",
                    "-interaction=nonstopmode",
                    "-halt-on-error",
                    "-output-directory=" + tmpdir,
                    main_path,
                ],
                capture_output=True,
                text=True,
                timeout=120,
                cwd=tmpdir,
            )
            
            pdf_name = main_file.replace(".tex", ".pdf")
            pdf_path = os.path.join(tmpdir, pdf_name)
            
            if os.path.exists(pdf_path):
                # Copy to output directory
                output_path = os.path.join(OUTPUT_DIR, project_id, pdf_name)
                os.makedirs(os.path.dirname(output_path), exist_ok=True)
                shutil.copy2(pdf_path, output_path)
                
                return {
                    "success": True,
                    "pdf_path": output_path,
                    "log": result.stdout[-5000:] if result.stdout else None,
                }
            else:
                return {
                    "success": False,
                    "error": result.stdout[-5000:] if result.stdout else "Compilation failed",
                    "log": result.stderr,
                }
                
        except subprocess.TimeoutExpired:
            return {"success": False, "error": "Compilation timed out"}
        except Exception as e:
            return {"success": False, "error": str(e)}


def main():
    """Main worker loop."""
    print("🔧 LaTeX Worker starting...")
    
    r = redis.from_url(REDIS_URL)
    pubsub = r.pubsub()
    
    print("📡 Listening for compilation jobs...")
    
    while True:
        # Use blocking pop from queue
        job_data = r.blpop("latex:jobs", timeout=30)
        
        if job_data:
            _, job_json = job_data
            job = json.loads(job_json)
            
            print(f"📝 Compiling project: {job['project_id']}")
            
            result = compile_latex(job)
            
            # Store result
            r.setex(
                f"latex:result:{job['project_id']}",
                3600,  # 1 hour TTL
                json.dumps(result),
            )
            
            # Notify completion
            r.publish(f"latex:done:{job['project_id']}", json.dumps(result))
            
            print(f"✅ Done: {job['project_id']} - {'success' if result['success'] else 'failed'}")


if __name__ == "__main__":
    main()
