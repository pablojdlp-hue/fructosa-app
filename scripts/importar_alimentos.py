"""Convierte la hoja «alimentos» del Excel en src/data/alimentos.json.

Uso: pip install openpyxl && python scripts/importar_alimentos.py
"""
import json
import re
import unicodedata
from pathlib import Path

import openpyxl

RAIZ = Path(__file__).resolve().parent.parent

# La tabla los da por libres, pero por su composición no pueden serlo.
DUDOSOS = {
    "isomalt": "Es un poliol, de la misma familia que el sorbitol.",
    "jarabe-de-arce": "Es casi todo sacarosa, que contiene fructosa, y la tabla pone 0 g.",
}


def identificador(nombre):
    s = unicodedata.normalize("NFD", nombre.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def numero(v):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) else None


def duda(a):
    """Motivo por el que el nivel no cuadra con los propios datos, o None."""
    if a["id"] in DUDOSOS:
        return DUDOSOS[a["id"]]
    if a["nivel"] is None or a["nivel"] > 2:
        return None
    if (a["sorbitol"] or 0) >= 0.5:
        return "Contiene sorbitol y el nivel de la tabla es bajo."
    if (a["fructosa"] or 0) >= (5 if a["nivel"] == 2 else 1):
        return "Tiene bastante fructosa para el nivel que le da la tabla."
    return None


def main():
    hoja = openpyxl.load_workbook(RAIZ / "datos/alimentos_y_recetas.xlsx", data_only=True)["alimentos"]
    grupos = {}
    for nombre, hidratos, fructosa, glucosa, sorbitol, tipo, nivel, *_ in hoja.iter_rows(min_row=2, values_only=True):
        if not nombre:
            continue
        nombre = re.sub(r"\s+", " ", str(nombre)).strip()
        nombre = nombre[0].upper() + nombre[1:]
        tipo = (tipo or "Otros").strip()
        a = {
            "id": identificador(nombre),
            "nombre": nombre,
            "tipo": tipo[0].upper() + tipo[1:],
            "hidratos": numero(hidratos),
            "fructosa": numero(fructosa),
            "glucosa": numero(glucosa),
            "sorbitol": numero(sorbitol),
            "nivel": numero(nivel),
        }
        grupos.setdefault(re.sub(r"s$", "", a["id"]), []).append(a)

    alimentos = []
    for repetidos in grupos.values():
        # Entre repetidos manda el nivel más prudente; los huecos se rellenan con el otro.
        repetidos.sort(key=lambda a: -1 if a["nivel"] is None else a["nivel"], reverse=True)
        final = dict(repetidos[0])
        for otro in repetidos[1:]:
            print("Repetido:", final["nombre"], final["nivel"], "/", otro["nombre"], otro["nivel"])
            for k, v in otro.items():
                if final[k] is None:
                    final[k] = v
        # El nivel va por intolerancia para poder añadir otras.
        motivo = duda(final)
        final["niveles"] = {"fructosa": final.pop("nivel")}
        if motivo:
            final["duda"] = motivo
        alimentos.append(final)

    alimentos.sort(key=lambda a: a["id"])
    lineas = ",\n".join(json.dumps(a, ensure_ascii=False) for a in alimentos)
    (RAIZ / "src/data/alimentos.json").write_text(f"[\n{lineas}\n]\n", encoding="utf-8")
    print(len(alimentos), "alimentos;", sum("duda" in a for a in alimentos), "dudosos")


if __name__ == "__main__":
    main()
