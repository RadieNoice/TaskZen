npm install
npm run dev
pip install -r requirements.txt
uvicorn main:app --reload


Docker
docker build -t <frontend>: latest ./frontend
docker build -t <backend>: latest ./backend
docker run -p 5173:80 frotnend
