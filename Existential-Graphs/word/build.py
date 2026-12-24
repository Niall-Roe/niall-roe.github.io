"""The Word panel: one page made from the graph code in ../src and the panel's own two files. Usage: python3 build.py
It fetches one thing at run time, Microsoft's office.js, which Word requires of every add-in."""
from pathlib import Path
H = Path(__file__).parent
src = ''.join((H.parent/'src'/f).read_text() + '\n' for f in ('01-core.js','02-parse.js','03-compile.js','04-read.js','05-semantics.js','06-rules.js','08-render.js','09-egnotation.js'))
out = (H/'src/pane.html').read_text().replace('/*@@SRC@@*/', src).replace('/*@@PANE@@*/', (H/'src/pane.js').read_text())
(H/'index.html').write_text(out); print(len(out)//1024, 'KB')
