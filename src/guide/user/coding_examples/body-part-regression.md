# Body Part Regression for CT Images

::: warning Info
This tutorial shows how to run a simple, single‑round body part regression (BPR) analysis on CT images in **FLAME** using the provided `analysis.py` script.
It reuses the generic concepts from the guides on [Coding an Analysis](/guide/user/analysis-coding) and the [Core SDK](/guide/user/sdk-core-doc). For hub usage basics see [Starting an Analysis](/guide/user/analysis).
:::

::: info Download
Download the full reference scripts `analysis.py` and `input_crawler.py` from the [imaging-analyses repository](https://github.com/PrivateAIM/imaging-analyses/tree/main/bpr).
:::

## Goal
This tutorial demonstrates how to determine the examined body region of every CT volume on the participating nodes with [Body Part Regression](https://github.com/MIC-DKFZ/BodyPartRegression). BPR predicts a score for every slice, from pelvis (0) to head (100), and derives the examined body part, for example `CHEST` or `HEAD-NECK-CHEST-ABDOMEN-PELVIS`.

This is useful to check CT data from several sites before a study, for example whether the scans really cover the expected body region. The images never leave the nodes.

## What the Script Does
* The analyzer reads the node's S3 data store. DICOM files are grouped into series and split into single 3D volumes. Archives (`.tar`, also compressed) are unpacked.
* Every image gets an opaque ID (`case-0001`, `case-0002`, …). File names, paths and UIDs are not returned.
* Only CT is processed. Other modalities, volumes with fewer than 3 slices and unreadable images are listed with a short message.
* Each CT volume is converted to NIfTI on the node and passed to the public BPR model (CPU).
* The aggregator collects the results of all nodes. Single round (`simple_analysis=True`).

## Prerequisites
- A project (proposal) with at least one analyzer node and one aggregator node approved (see [Project Guide](/guide/user/project)).
- The **BPR** master image (`python/use-cases/bpr`). It contains the BPR package and the public BPR model.
- MinIO (S3) datastores with the CT images configured on each participating node. See admin docs for bucket setup: [Bucket Setup](/guide/admin/bucket-setup-for-data-store) & [Data Store Management](/guide/admin/data-store-management).
- Upload `analysis.py` and `input_crawler.py`, and choose `analysis.py` as the entrypoint.

Optional arguments:

| Argument | Default | Description |
|---|---|---|
| `--image_data` | all files | S3 key of the input images |
| `--file_endings` | `.dcm` | file types to read, e.g. `.dcm .nii.gz .nii .nrrd` |

## Output Structure
A list with one dictionary per node:

```python
[
    {
        "case-0001": {"json": {"cleaned slice scores": [...], "body part examined tag": "CHEST", ...}},
        "case-0002": {"basic_error": "Modality MR is not supported, only CT."},
        "summary": {"n_cases": 2, "n_dicom_series": 2, "n_volume_files": 0, "n_invalid": 0, "skipped_files": {}},
        "node_id": "8f3c…",
    },
]
```

| Field | Meaning |
|---|---|
| `json` | the BPR result of a volume: slice scores, the slice indices per body part and the derived `body part examined tag` |
| `basic_error` | why a case or volume has no result |
| `summary` | counts of the input, no IDs |
| `node_id` | the node that sent this entry. The list is not ordered by node |

## See Also
* [Core SDK Reference](/guide/user/sdk-core-doc)
* [Coding an Analysis](/guide/user/analysis-coding)
* [Body Part Regression](https://github.com/MIC-DKFZ/BodyPartRegression) on GitHub
* Schuhegger, S. (2021). MIC-DKFZ/BodyPartRegression (v1.0). Zenodo. https://doi.org/10.5281/zenodo.5195341
* The public BPR model ([Zenodo 5113483](https://zenodo.org/records/5113483)) is licensed under CC BY-SA 4.0.

----

Author: Elisa Stegmeier
