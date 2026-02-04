from __future__ import annotations

import asyncio
from functools import lru_cache
from typing import Optional, Tuple

import boto3
from botocore.exceptions import ClientError
from botocore.config import Config

from app.core.config import settings


@lru_cache(maxsize=1)
def _s3_client():
    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
        region_name=settings.S3_REGION,
        config=Config(
            retries={"max_attempts": 3, "mode": "standard"},
            s3={"addressing_style": "path" if settings.S3_FORCE_PATH_STYLE else "auto"},
        ),
    )


async def ensure_bucket_exists() -> None:
    client = _s3_client()

    def _ensure() -> None:
        try:
            client.head_bucket(Bucket=settings.S3_BUCKET)
        except ClientError as exc:
            error_code = exc.response.get("Error", {}).get("Code", "")
            if error_code in {"404", "NoSuchBucket", "NotFound"}:
                create_params = {"Bucket": settings.S3_BUCKET}
                if settings.S3_REGION != "us-east-1":
                    create_params["CreateBucketConfiguration"] = {
                        "LocationConstraint": settings.S3_REGION
                    }
                client.create_bucket(**create_params)
            else:
                raise

    await asyncio.to_thread(_ensure)


async def upload_bytes(key: str, data: bytes, content_type: Optional[str] = None) -> None:
    await ensure_bucket_exists()
    client = _s3_client()

    def _upload() -> None:
        extra_args = {"ContentType": content_type} if content_type else {}
        client.put_object(Bucket=settings.S3_BUCKET, Key=key, Body=data, **extra_args)

    await asyncio.to_thread(_upload)


async def download_bytes(key: str) -> Tuple[bytes, Optional[str]]:
    await ensure_bucket_exists()
    client = _s3_client()

    def _download() -> Tuple[bytes, Optional[str]]:
        response = client.get_object(Bucket=settings.S3_BUCKET, Key=key)
        body = response["Body"].read()
        content_type = response.get("ContentType")
        return body, content_type

    return await asyncio.to_thread(_download)


async def generate_presigned_url(key: str, expires_in: int) -> str:
    await ensure_bucket_exists()
    client = _s3_client()

    def _sign() -> str:
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": key},
            ExpiresIn=expires_in,
        )

    return await asyncio.to_thread(_sign)
