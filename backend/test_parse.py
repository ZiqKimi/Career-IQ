from pyresparser import ResumeParser
print("Testing pyresparser...")
try:
    data = ResumeParser("../test_resume.txt").get_extracted_data()
    print(data)
except Exception as e:
    print(f"Error: {e}")
