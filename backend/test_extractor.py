import re
import spacy
from pdfminer.high_level import extract_text
import docx2txt
import pandas as pd

def extract_resume_data(file_path):
    text = ""
    if file_path.endswith('.pdf'):
        text = extract_text(file_path)
    elif file_path.endswith('.docx'):
        text = docx2txt.process(file_path)
    
    if not text:
        return None
        
    text = text.replace('\n', ' ')
    
    # Extract email
    email_match = re.search(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+', text)
    email = email_match.group(0) if email_match else None
    
    # Extract phone
    phone_match = re.search(r'\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
    phone = phone_match.group(0) if phone_match else None
    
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
    skills_csv = pd.read_csv('./env/lib/python3.12/site-packages/pyresparser/skills.csv', header=None)
    skills_list = skills_csv[0].str.lower().tolist()
    
    # Simple skill extraction (just string match)
    found_skills = set()
    text_lower = text.lower()
    
    for token in doc:
        if token.text.lower() in skills_list and len(token.text) > 2:
            found_skills.add(token.text.capitalize())
            
    for chunk in doc.noun_chunks:
        if chunk.text.lower() in skills_list:
            found_skills.add(chunk.text.title())
            
    return {
        "name": name,
        "email": email,
        "phone": phone,
        "skills": list(found_skills)
    }

print(extract_resume_data("../test_resume.txt"))
