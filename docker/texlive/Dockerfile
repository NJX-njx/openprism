FROM debian:bookworm-slim

# Install TeX Live and additional tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    texlive-full \
    latexmk \
    python3 \
    python3-pip \
    ghostscript \
    imagemagick \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies for the worker
RUN pip3 install --break-system-packages redis

WORKDIR /workspace

# Create output directory
RUN mkdir -p /output && chmod 777 /output

# Copy worker script
COPY worker.py /app/worker.py

CMD ["python3", "/app/worker.py"]
