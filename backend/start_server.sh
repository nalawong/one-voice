#!/bin/bash

# Production startup script for voice masking backend
# Sets PYTHONPATH to include the seed_vc modules

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Set PYTHONPATH to include the seed_vc modules
export PYTHONPATH="${SCRIPT_DIR}/lib/seed_vc:${PYTHONPATH}"

# Optional: Set other environment variables
export HF_HUB_CACHE="${SCRIPT_DIR}/checkpoints/hf_cache"

# Print the PYTHONPATH for debugging
echo "PYTHONPATH set to: ${PYTHONPATH}"

# Start the FastAPI server
echo "Starting voice masking backend server..."
uvicorn server:app --reload