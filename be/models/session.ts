import {
  type Association,
  type BelongsToGetAssociationMixin,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  Op,
  Sequelize
} from "sequelize";
import {type EDataTypes} from "./types/EDataTypes.ts";
import {User} from "./user.ts";
import {type Request} from "express"
import {createHmac, randomBytes} from "node:crypto";

// TODO: extract API token operations to a separate class
// TODO: make API token JWT
// TODO: implement the session as middleware

export class Session extends Model<
  InferAttributes<Session, { omit: 'user' }>,
  InferCreationAttributes<Session, { omit: 'user' }>
> {
  declare key: string
  declare userId: string
  declare ipAddress: string
  declare userAgent: string
  declare payload: string
  declare lastActivity: number

  declare user: NonAttribute<User>
  declare getUser: BelongsToGetAssociationMixin<User>

  declare static associations: {
    user: Association<Session, User>
  }

  static associate() {
    Session.belongsTo(User, { targetKey: 'id', foreignKey: 'userId', as: 'user' })
  }

  /**
   * Builds a new Session object
   *
   * The Request must have a valid `ip` field and a `User-Agent` header
   *
   * @param user the User owning the Session
   * @param request
   *
   * @returns a record containing the Session and its unhashed key
   * @throws ReferenceError when either `Request.ip` or the `User-Agent` header are undefined
   */
  static make(user: User, request: Request): {
    key: string,
    session: Session
  } {
    const key = randomBytes(4).toHex()
    const pepper = process.env.pepper ?? ''
    const hmac = createHmac('sha-256', pepper)
    const hash = hmac.update(key).digest().toHex()

    let ip, agent
    if (!(ip = request.ip)) {
      throw new ReferenceError('The Request.ip field is undefined')
    }
    if (!(agent = request.get('user-agent'))) {
      throw new ReferenceError('The User-Agent header is not set in the Request')
    }

    const session = Session.build({
      key: hash,
      userId: user.id,
      ipAddress: ip,
      userAgent: agent,
      payload: "{}",
      lastActivity: Date.now()
    })

    return {
      key: key,
      session: session
    }
  }

  /**
   * Finds a Session object to match with the Request
   *
   * The Request must have a valid `ip` field and `Access: Bearer` and `User-Agent` headers set
   *
   * @param request
   *
   * @returns a promise resolving to the matched Session object or `null`
   * @throws ReferenceError when one of the required Request parameters is undefined
   * @throws Error when the `Authorization` header is formatted improperly
   */
  static async match(request: Request): Promise<Session|null> {
    const keyHeader = request.get('Authorization')
    if (!keyHeader) {
      throw new ReferenceError('The Authorization header is not set in the Request')
    }
    const key = keyHeader.match(/(<=?Bearer ).[0-9a-f]{16}/)?.[0]
    if (!key) {
      throw new Error('The Authorization header is formatted improperly')
    }

    let ip, agent
    if (!(ip = request.ip)) {
      throw new ReferenceError('The Request.ip field is undefined')
    }
    if (!(agent = request.get('user-agent'))) {
      throw new ReferenceError('The User-Agent header is not set in the Request')
    }

    const pepper = process.env.pepper ?? ''
    const hmac = createHmac('sha-256', pepper)
    const hash = hmac.update(key).digest().toHex()

    return await Session.findOne({
      where: {
        key: {
          [Op.eq]: hash
        },
        ipAddress: {
          [Op.eq]: ip
        },
        userAgent: {
          [Op.eq]: agent
        }
      }
    })
  }
}

export default (sequelize: Sequelize, DataTypes: EDataTypes) => {
  Session.init({
    key: {
      type: DataTypes.CHAR(64),
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.ULID,
      allowNull: false
    },
    ipAddress: {
      type: DataTypes.CHAR(45),
      allowNull: false,
      validate: {
        isIPv4: true
      }
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON
    },
    lastActivity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      get(): Date {
        return new Date(this.getDataValue('lastActivity'))
      },
      set(value: Date|number) {
        this.setDataValue('lastActivity', typeof value === 'number' ? value : value.getTime())
      }
    }
  }, {
    sequelize,
    modelName: 'Session',
    tableName: 'sessions',
    underscored: true
  })

  return Session
}