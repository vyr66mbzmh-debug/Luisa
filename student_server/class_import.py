"""Bounded XLSX reader for two ISAMS exports. Never evaluate formulas or retain raw files."""
from io import BytesIO
import posixpath
import re
import unicodedata
from zipfile import ZipFile, BadZipFile
from xml.etree import ElementTree as ET

NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def normal(value):
    return ' '.join(unicodedata.normalize('NFKC', str(value or '')).casefold().split())


def school_number(value):
    text = str(value or '').strip()
    if re.fullmatch(r'[0-9]{1,5}(?:\.0)?', text):
        return text.removesuffix('.0').zfill(5)
    raise ValueError('School numbers must contain five ASCII digits.')


def short_label(code):
    return re.sub(r'^(L6|U6)-Ma-[15]', r'\1', code) if code.startswith(('L6-', 'U6-')) else code.replace('-Ma-', '')


def sheets(blob):
    if len(blob) > 12_000_000:
        raise ValueError('Workbook exceeds the 12 MB upload limit.')
    try:
        archive = ZipFile(BytesIO(blob))
        files = archive.infolist()
        if len(files) > 3000 or sum(f.file_size for f in files) > 60_000_000:
            raise ValueError('Workbook expanded size exceeds the import limit.')

        def xml(name):
            data = archive.read(name)
            if b'<!DOCTYPE' in data.upper() or b'<!ENTITY' in data.upper():
                raise ValueError('XML declarations are not supported.')
            return ET.fromstring(data)

        strings = []
        if 'xl/sharedStrings.xml' in archive.namelist():
            strings = [''.join(n.itertext()) for n in xml('xl/sharedStrings.xml').findall('s:si', NS)]
        links = {n.get('Id'): n.get('Target') for n in xml('xl/_rels/workbook.xml.rels')}
        result = []
        for sheet in xml('xl/workbook.xml').findall('s:sheets/s:sheet', NS):
            target = links[sheet.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')]
            target = posixpath.normpath(target.lstrip('/') if target.startswith('/') else 'xl/' + target)
            if not target.startswith('xl/') or '..' in target.split('/'):
                raise ValueError('Invalid worksheet path.')
            rows = []
            for row in xml(target).findall('s:sheetData/s:row', NS):
                rn = int(row.get('r'))
                if rn > 10000:
                    raise ValueError('Worksheet exceeds the row limit.')
                cells = {}
                previous_col = 0
                for cell in row.findall('s:c', NS):
                    ref = cell.get('r', '')
                    letters = re.match(r'[A-Z]+', ref)
                    col = previous_col + 1
                    if letters:
                        col = 0
                        for letter in letters[0]:
                            col = col * 26 + ord(letter) - 64
                    previous_col = col
                    if col > 200:
                        continue
                    value = cell.findtext('s:v', default='', namespaces=NS)
                    if cell.find('s:f', NS) is not None:
                        value = ''  # Formula results are not reliable identifiers.
                    elif cell.get('t') == 's':
                        value = strings[int(value)]
                    elif cell.get('t') == 'inlineStr':
                        value = ''.join(cell.find('s:is', NS).itertext())
                    cells[col] = value.strip()
                rows.append((rn, cells))
            result.append((sheet.get('name'), rows))
        return result
    except (BadZipFile, KeyError, ET.ParseError, IndexError, TypeError) as exc:
        raise ValueError('This is not a supported ISAMS XLSX export.') from exc


def set_lists(blob, resolve):
    classes = []
    for title, rows in sheets(blob):
        match = re.match(r'((?:L6|U6|H|R|S)-Ma-[A-Za-z0-9]+)', title)
        if not match:
            continue
        code = match[1]
        header = next(((rn, {normal(v): k for k, v in cells.items()}) for rn, cells in rows
                       if 'preferred name' in map(normal, cells.values())), None)
        if not header or 'surname' not in header[1]:
            raise ValueError('Each set needs Preferred Name and Surname columns.')
        rn, columns = header
        members = []
        for rownum, cells in rows:
            if rownum <= rn:
                continue
            preferred = cells.get(columns['preferred name'], '')
            surname = cells.get(columns['surname'], '')
            if not preferred or not surname:
                break
            number_col = columns.get('school number')
            number = school_number(cells.get(number_col)) if number_col else resolve(code, preferred, surname)
            if not number:
                raise ValueError('An entry cannot be matched uniquely. Include School Number in the export or add it manually.')
            members.append(dict(number=number, preferred=preferred, initials=surname))
        if members:
            for pupil in members:
                surname=pupil['initials'];n=min(2,len(surname))
                while n<len(surname) and any(other is not pupil and normal(other['preferred'])==normal(pupil['preferred']) and normal(other['initials'][:n])==normal(surname[:n]) for other in members):
                    n+=1
                pupil['_minimal']=surname[:n]
            for pupil in members:
                if code.startswith(('L6-', 'U6-')):
                    pupil['exam_surname'] = pupil['initials']
                pupil['initials'] = pupil.pop('_minimal')
            classes.append(dict(code=code, label=short_label(code), members=members))
    if not classes:
        raise ValueError('No supported mathematics sets found.')
    return classes


def timetable(blob):
    book = sheets(blob)
    sheet = next((rows for title, rows in book if title == 'Timetable'), None)
    if sheet is None:
        raise ValueError('Choose the Department Teacher Spreadsheet export with a Timetable sheet.')
    rows = dict(sheet)
    if not all(rows.get(2, {}).get(3 + day * 8) == name for day, name in enumerate(
            ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])):
        raise ValueError('Timetable day headings do not match the supported export.')
    if any(rows.get(3, {}).get(col) != str((col - 3) % 8 + 1) for col in range(3, 51)):
        raise ValueError('Timetable period headings must be 1–8 for each day.')
    lessons = []
    for rn, cells in sheet:
        if rn < 4 or not cells.get(2):
            continue
        teacher = cells[2].casefold()
        if not re.fullmatch('[a-z][a-z0-9]{0,31}', teacher):
            raise ValueError('Invalid teacher acronym.')
        for col in range(3, 51):
            if not cells.get(col):
                continue
            parts = cells[col].splitlines()
            if len(parts) != 3 or not re.fullmatch(r'(?:L6|U6|H|R|S)-Ma-[A-Za-z0-9]+', parts[0]):
                raise ValueError('A lesson cell is not in the expected set / subject / room format.')
            lessons.append(dict(day=(col-3)//8, period=(col-3)%8+1, room=parts[2], code=parts[0], teacher=teacher))
    if not lessons:
        raise ValueError('No lessons found.')
    return lessons
