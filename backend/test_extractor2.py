import re
import spacy
from pdfminer.high_level import extract_text
import docx2txt
import csv

def extract_resume_data(file_path):
    text = ""
    if file_path.endswith('.pdf'):
        text = extract_text(file_path)
    elif file_path.endswith('.docx'):
        text = docx2txt.process(file_path)
    else:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            text = f.read()
    
    if not text:
        return {}
        
    text = text.replace('\n', ' ')
    
    # Extract email
    email_match = re.search(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+', text)
    email = email_match.group(0) if email_match else None
    
    # Extract phone
    phone_match = re.search(r'\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
    mobile_number = phone_match.group(0) if phone_match else None
    
    # Load NLP
    nlp = spacy.load('en_core_web_sm')
    doc = nlp(text)
    
    # Extract name (first PERSON found)
    name = None
    for ent in doc.ents:
        if ent.label_ == 'PERSON':
            name = ent.text
            break
            
    # Load skills
    skills_list = []
    try:
        import pkg_resources
        # try to get pyresparser's skills if installed
        skills_path = pkg_resources.resource_filename('pyresparser', 'skills.csv')
        with open(skills_path, 'r', encoding='utf-8') as f:
            reader = csv.reader(f)
            for row in reader:
                if row:
                    skills_list.append(row[0].lower())
    except:
        # fallback generic skills
        skills_list = ['python', 'react', 'java', 'c++', 'javascript', 'html', 'css', 'sql', 'aws', 'docker', 'machine learning']
    
    skills_set = set(skills_list)
    found_skills = set()
    
    for token in doc:
        if token.text.lower() in skills_set and len(token.text) > 2:
            found_skills.add(token.text.capitalize())
            
    for chunk in doc.noun_chunks:
        chunk_text = chunk.text.lower().strip()
        if chunk_text in skills_set:
            found_skills.add(chunk_text.title())
            
    return {
        "name": name,
        "email": email,
        "mobile_number": mobile_number,
        "skills": list(found_skills)
    }

print(extract_resume_data("../test_resume.txt"))
