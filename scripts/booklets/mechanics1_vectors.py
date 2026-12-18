"""Regenerate the Mechanics 1 modelling diagrams from TikZ using TeX Live."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess

ASSETS = Path(__file__).resolve().parents[2] / 'resources/teaching/v003/applied-year-1/assets'
PREAMBLE = r'''\def\pgfsysdriver{pgfsys-dvisvgm.def}
\documentclass[tikz,border=4pt]{standalone}
\usetikzlibrary{arrows.meta}
\definecolor{navy}{HTML}{183957}
\definecolor{blue}{HTML}{126496}
\begin{document}
\begin{tikzpicture}[navy,thick,>=Stealth,force/.style={->,blue,very thick}]
'''
END = '\\end{tikzpicture}\n\\end{document}\n'
DRAWINGS = {
    'forces': r'''
\draw (-2.3,-.35)--(2.3,-.35);
\draw[fill=blue!10] (-.65,-.35) rectangle (.65,.35);
\draw[force] (0,0)--(0,1.22) node[above]{Reaction};
\draw[force] (0,0)--(0,-1.22) node[below]{Weight};
\draw[force] (0,0)--(2.2,0) node[above left]{Tension};
\draw[force] (0,0)--(-2.2,0) node[above right]{Friction};
\begin{scope}[xshift=5.1cm]
\draw (0,1.08) circle (.42);
\draw (-.42,-.5)--(-.42,1.08) arc (180:0:.42)--(.42,-.5);
\foreach \s/\m in {-1/3,1/4}{
  \draw[fill=blue!10] (\s*.42,-.5) circle (.12);
  \node at (\s*1.1,-.5) {$\m\,\mathrm{kg}$};
  \draw[force] (\s*.42,-.38)--(\s*.42,.44) node[xshift=\s*9pt] {$T$};
  \draw[force] (\s*.42,-.62)--(\s*.42,-1.46) node[xshift=\s*12pt] {$\m g$};
  \draw[->] (\s*1.9,-.5+\s*.44)--(\s*1.9,-.5-\s*.44) node[xshift=\s*7pt] {$a$};
}
\end{scope}
''',
    'displacement': r'''
\draw[force] (0,0) node[below left]{$A$}--(1.8,2.4) node[above right]{$B$};
\draw[dashed] (0,0)--(1.8,0) node[midway,below]{$3\,\mathrm m$}--(1.8,2.4) node[midway,right]{$4\,\mathrm m$};
\node at (.33,1.55) {$5\,\mathrm m$};
''',
    'backwards': r'''
\draw[->] (0,1)--(5,1) node[midway,above]{Positive direction};
\draw[force] (4.5,0) node[below]{Start}--(.5,0) node[below]{Finish} node[midway,above]{$3\,\mathrm m$};
''',
    'route': r'''
\draw[force] (0,0) node[left]{$A$}--(2.1,1.4) node[above]{$B$} node[midway,above left]{$6\mathbf i+4\mathbf j$};
\draw[force] (2.1,1.4)--(3.85,-2.8) node[below]{$C$} node[midway,right]{$5\mathbf i-12\mathbf j$};
\draw[dashed,->] (0,0)--(3.85,-2.8);
''',
    'car': r'''
\draw[->] (0,0)--(5.2,0) node[right]{$\mathbf i$};
\draw[force] (0,0)--(4.5,-1.5);
\draw[dashed] (4.5,-1.5)--(4.5,0) node[midway,right]{$1$}--(0,0) node[midway,above]{$3$};
\draw (1.55,0) arc (0:-18.435:1.55);
\node at (1.98,-.31) {$\theta$};
''',
}
for name, start, end, amount in [
    ('up', 0, 60, r'5\,\mathrm m'),
    ('down', 0, -45, r'8\,\mathrm N'),
    ('left', -90, -150, r'6\,\mathrm N'),
    ('above', 180, 150, r'4\,\mathrm m'),
]:
    DRAWINGS[name] = rf'''
\coordinate (base) at ({start}:3.2);
\coordinate (tip) at ({end}:3);
\draw[->] (0,0)--(base);
\draw[force] (0,0)--(tip) node[{'below' if end<0 else 'above'}] {{\({amount}\)}};
\draw ({start}:.72) arc ({start}:{end}:.72);
\node at ({(end + start) / 2}:1.29) {{\({abs(end-start)}^\circ\)}};
'''


def build():
    with TemporaryDirectory() as work:
        for name, diagram in DRAWINGS.items():
            path = Path(work) / 'source.tex'
            path.write_text(PREAMBLE + diagram + END)
            subprocess.run(['latex', '-halt-on-error', '-interaction=batchmode', path.name],
                           check=True, cwd=work, stdout=subprocess.DEVNULL)
            dest = ASSETS / f'm1-modelling-{name}.svg'
            subprocess.run(['dvisvgm', '--no-fonts', '--exact', '--verbosity=0',
                            '--output=' + str(dest), 'source.dvi'], check=True, cwd=work)


if __name__ == '__main__':
    build()
