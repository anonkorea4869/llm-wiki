from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import dirs, pages, query, raw, search

app = FastAPI(title="LLM Wiki API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3100"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}


app.include_router(pages.router)
app.include_router(search.router)
app.include_router(raw.router)
app.include_router(dirs.router)
app.include_router(query.router)
