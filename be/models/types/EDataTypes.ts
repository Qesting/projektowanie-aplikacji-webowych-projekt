import {type AbstractDataTypeConstructor, DataTypes} from "sequelize";

export type EDataTypes = typeof DataTypes & {
  ULID: AbstractDataTypeConstructor
}