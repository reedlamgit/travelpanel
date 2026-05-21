from __future__ import annotations

from pydantic import BaseModel, Field


class CategoryFilterOption(BaseModel):
    slug: str
    label: str
    label_zh_hant: str
    count: int


class GeoFilterOption(BaseModel):
    slug: str
    label: str
    count: int


class FilterMetadataResponse(BaseModel):
    categories: list[CategoryFilterOption]
    continents: list[GeoFilterOption] = Field(default_factory=list)
    countries: list[GeoFilterOption] = Field(default_factory=list)
    regions: list[GeoFilterOption] = Field(default_factory=list)
    districts: list[GeoFilterOption] = Field(default_factory=list)
