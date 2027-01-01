import {json, type Response} from "express"
import express, {type Express} from "./session/Express.ts";
import cors from "cors"
import morgan from "morgan"
import type Request from "./session/Request.ts"

import db from "./models/_index.ts"
import {Op, Sequelize} from "sequelize";
import SessionInterface from "./session/SessionInterface.ts";
import validator from "validator"
import rejectIfAuthenticated from "./middleware/rejectIfAuthenticated.ts";
import {isValid, ulid} from "ulid";
import rejectIfNotAuthenticated from "./middleware/rejectIfNotAuthenticated.ts";
import requirePasswordAuthentication from "./middleware/requirePasswordAuthentication.ts";
import type {User} from "./models/user.ts";
import rejectIfNotMod from "./middleware/rejectIfNotMod.ts";

const app: Express = express(db)
app.dbi = db
// @ts-ignore
app.use([cors(), morgan("combined"), SessionInterface.middleware()])

// all the routes having @ts-ignore is because TypeScript gets a bit confused by inheritance here
// @ts-ignore
app.get("/", (_: Request, res: Response) => {
  res.json({
    message: "Witaj, świecie!",
    status: 200
  })
})

// @ts-ignore
app.get("/login", async (req: Request, res: Response) => {
  const user = await db.models.User.findOne({where: {
    username: {
      [Op.eq]: 'mod'
    }
  }})
  if (!user || !user.check('password')) {
    res.status(500)
    return
  }
  try {
    const sessionDesc = db.models.Session.make(req, user)
    sessionDesc.session = await sessionDesc.session.save()
    res.json({status: 200, token: sessionDesc.token})
  } catch (e) {
    res.status(500)
    res.json({error: 'An error occurred', status: 500})
  }
})

// @ts-ignore
app.post('/register', rejectIfAuthenticated(), json(), async (req: Request, res: Response) => {
  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const username = validator.trim(req.body?.username ?? '')
  const password = validator.trim(req.body?.password ?? '')
  const passwordConfirm = validator.trim(req.body?.passwordConfirm ?? '')

  if (!username) {
    error('username', 'required')
  }
  if (!validator.isLength(username, { min: 4, max: 255 })) {
    error('username', 'range:4,255')
  }
  const isUnique = (await app.dbi.models.User.count({
    where: {
      username: {
        [Op.eq]: username
      }
    }
  })) === 0
  if (!isUnique) {
    error('username', 'unique')
  }

  if (!password) {
    error('password', 'required')
  }
  if (!validator.isLength(password, { min: 8, max: 255 })) {
    error('password', 'range:8,255')
  }
  if (!/\p{Lu}/v.test(password) || !/\p{Ll}/v.test(password)) {
    error('password', 'password.mixedCase')
  }
  if (!/\p{Nd}/v.test(password)) {
    error('password', 'password.number')
  }
  if (!passwordConfirm || !validator.equals(passwordConfirm, password)) {
    error('password', 'confirm')
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  const user = await app.dbi.models.User.create({
    id: ulid(),
    username: username,
    password: password,
    isMod: false,
  })

  const token = await req._session.open(req, user)

  res.json({
    status: 200,
    user: user,
    token: token
  }).status(200)
})

// @ts-ignore
app.post('/login', rejectIfAuthenticated(), json(), async (req: Request, res: Response) => {

  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const username = validator.trim(req.body?.username ?? '')
  const password = validator.trim(req.body?.password ?? '')

  if (!username) {
    error('username', 'required')
  }
  if (!password) {
    error('password', 'required')
  }

  const user = await app.dbi.models.User.findOne({ where: {
    username: {
      [Op.eq]: username
    }
    } })

  if (!user || !user.check(password)) {
    error('username', 'exists')
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  const token = await req._session.open(req, user)

  res.json({
    status: 200,
    user: user,
    token: token
  }).status(200)
})

// @ts-ignore
app.get('/logout', rejectIfNotAuthenticated(), async (req: Request, res: Response) => {
  try {
    await req._session.destroy()
    res.json({
      status: 200
    }).status(200)
  } catch (e) {
    res.json({
      status: 400
    }).status(400)
  }
})

// @ts-ignore
app.get('/users/:id', async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const page = req.query?.page
    ? parseInt(req.query.page as string)
    : 1
  const pageSize = req.query?.pageSize
    ? parseInt(req.query.pageSize as string)
    : 12

  if (page < 1 || pageSize < 1) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  // the fetching of user and their posts has to be done in two steps
  // because Sequelize does not have proper subquery support and tells you to use literals
  // which you don't do with something that has to be parametrised
  const user = await app.dbi.models.User.findOne({
    where: {
      id: {
        [Op.eq]: id
      }
    }
  })

  if (!user) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  const posts = await app.dbi.models.Post.findAll({
    where: {
      userId: { [Op.eq]: id }
    },
    limit: pageSize,
    offset: (page - 1) * pageSize,
    order: [
      [ Sequelize.col('Post.id'), 'DESC' ]
    ]
  })
  const postCount = await app.dbi.models.Post.count({
    where: {
      userId: { [Op.eq]: id }
    }
  })

  const authenticated = await req._session.user()

  if (authenticated?.isMod || authenticated?.id === user.id) {
    const rulings = await app.dbi.models.Ruling.findAll({
      where: {
        [Op.and]: {
          userId: { [Op.eq]: user.id },
          isActive: { [Op.eq]: true }
        }
      }
    })
    res.json({
      status: 200,
      user: user,
      posts: posts,
      rulings: rulings
    })
  } else {
    res.json({
      status: 200,
      user: user,
      posts: posts,
      pages: Math.ceil(postCount / pageSize)
    }).status(200)
  }
})

// @ts-ignore
app.delete('/users/:id', rejectIfNotAuthenticated(), json(), requirePasswordAuthentication(), async (req: Request, res: Response) => {
  // there is an authenticated user because rejectIfNotAuthenticated let the request pass through
  // null is impossible
  const authenticated = (await req._session.user()) as User
  const id = req.params.id as string

  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  if (!authenticated.isMod && authenticated.id !== id) {
    res.json({
      status: 403
    }).status(403)
    return
  }

  const user = await app.dbi.models.User.findOne({
    where: {
      id: {
        [Op.eq]: id
      }
    }
  })

  if (!user) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  // TODO: cascading foreign keys
  await app.dbi.models.Session.destroy({
    where: {
      userId: {
        [Op.eq]: id
      }
    }
  })
  await app.dbi.models.Ruling.destroy({
    where: {
      [Op.or]: {
        userId: { [Op.eq]: id },
        appliedBy: { [Op.eq]: id }
      }
    }
  })
  await app.dbi.models.Report.destroy({
    where: {
      [Op.or]: {
        reportedBy: { [Op.eq]: id },
        consideredBy: { [Op.eq]: id }
      }
    }
  })
  const posts = await app.dbi.models.Post.findAll({
    where: {
      userId: { [Op.eq]: id }
    },
    attributes: [ 'id' ]
  })
  const postIds = posts.map(e => e.id)
  await app.dbi.models.Comment.destroy({
    where: {
      [Op.or]: {
        userId: { [Op.eq]: id },
        postId: { [Op.in]: postIds }
      }
    }
  })
  if (postIds.length) {
    await app.dbi.models.Post.destroy({
      where: {
        id: {[Op.in]: postIds}
      }
    })
  }
  await user.destroy()

  res.json({
    status: 200
  }).status(200)
})

// @ts-ignore
app.get('/posts', async (req: Request, res: Response) => {
  const page = req.query?.page
    ? parseInt(req.query.page as string)
    : 1
  const pageSize = req.query?.pageSize
    ? parseInt(req.query.pageSize as string)
    : 12
  const searchQuery = req.query?.search === undefined
    ? ''
    : req.query.search as string

  if (page < 1 || pageSize < 1) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const postCount = await app.dbi.models.Post.count({
    where: {
      title: { [Op.iLike]: `%${searchQuery}%` }
    }
  })

  const posts = await app.dbi.models.Post.findAll({
    attributes: [
      'id', 'userId', 'title', 'createdAt', 'updatedAt'
    ],
    where: {
      title: { [Op.iLike]: `%${searchQuery}%` }
    },
    limit: pageSize,
    offset: pageSize * (page - 1),
    include: {
      model: app.dbi.models.User,
      as: 'user',
      attributes: [ 'id', 'username' ]
    },
    order: [
      [ Sequelize.col('Post.id'), 'DESC' ]
    ]
  })

  res.json({
    status: 200,
    posts: posts,
    pages: Math.ceil(postCount / pageSize)
  })
})

// @ts-ignore
app.get('/posts/:id', async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const page = req.query?.page
    ? parseInt(req.query.page as string)
    : 1
  const pageSize = req.query?.pageSize
    ? parseInt(req.query.pageSize as string)
    : 12

  if (page < 1 || pageSize < 1) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const post = await app.dbi.models.Post.findOne({
    where: {
      id: { [Op.eq]: id }
    },
    include: [
      {
        model: app.dbi.models.User,
        as: 'user',
        attributes: [
          'id', 'username'
        ]
      }
    ]
  })

  if (!post) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  const commentCount = await app.dbi.models.Comment.count({
    where: {
      postId: { [Op.eq]: id }
    }
  })

  const postObj = post.get()

  // @ts-ignore
  postObj.comments = await app.dbi.models.Comment.findAll({
    where: {
      postId: {[Op.eq]: id}
    },
    order: [
      [Sequelize.col('Comment.id'), 'DESC']
    ],
    limit: pageSize,
    offset: (page - 1) * pageSize,
    include: [
      {
        model: app.dbi.models.User,
        as: 'user',
        attributes: [
          'id', 'username'
        ]
      }
    ]
  })

  res.json({
    status: 200,
    post: postObj,
    pages: Math.ceil(commentCount / pageSize)
  }).status(200)
})

// @ts-ignore
app.post('/posts', rejectIfNotAuthenticated(), json(), async (req: Request, res: Response) => {
  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const title = validator.trim(req.body?.title ?? '')
  const content = validator.trim(req.body?.content ?? '')

  if (!title) {
    error('title', 'required')
  }
  if (!validator.isLength(title, { min: 4, max: 255 })) {
    error('title', 'range:4,255')
  }

  if (!content) {
    error('content', 'required')
  }
  if (!validator.isLength(content, { max: 65536 })) {
    error('content', 'max:65536')
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  const userId = req._session.id() as string // authentication checked
  const post = await app.dbi.models.Post.create({
    id: ulid(),
    userId: userId,
    title: title,
    content: content
  })

  res.json({
    status: 200,
    post: post
  }).status(200)
})

// @ts-ignore
app.patch('/posts/:id', rejectIfNotAuthenticated(), json(), async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const post = await app.dbi.models.Post.findOne({
    where: {
      id: { [Op.eq]: id }
    },
    include: {
      model: app.dbi.models.Comment,
      as: 'comments',
      include: [
        {
          model: app.dbi.models.User,
          as: 'user',
          attributes: [
            'id', 'username'
          ]
        }
      ]
    }
  })

  if (!post) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  if (post.userId !== req._session.id()) {
    res.json({
      status: 403
    }).status(403)
  }

  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const title = validator.trim(req.body?.title ?? '')
  const content = validator.trim(req.body?.content ?? '')

  if (!title) {
    error('title', 'required')
  }
  if (!validator.isLength(title, { min: 4, max: 255 })) {
    error('title', 'range:4,255')
  }

  if (!content) {
    error('content', 'required')
  }
  if (!validator.isLength(content, { max: 65536 })) {
    error('content', 'max:65536')
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  await post.update({
    title: title,
    content: content
  })

  res.json({
    status: 200,
    post: post
  }).status(200)
})

// @ts-ignore
app.delete('/posts/:id', rejectIfNotAuthenticated(), json(), async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const post = await app.dbi.models.Post.findOne({
    where: {
      id: { [Op.eq]: id }
    }
  })

  if (!post) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  const authenticated = await req._session.user() as User

  if (!authenticated.isMod && authenticated.id !== post.userId) {
    res.json({
      status: 403
    }).status(403)
    return
  }

  const comments = await app.dbi.models.Comment.findAll({
    where: {
      postId: { [Op.eq]: id }
    },
    attributes: [
      'id'
    ]
  })
  const commentIds = comments.map(e => e.id)

  await app.dbi.models.Report.destroy({
    where: {
      [Op.or]: [
        {
          [Op.and]: {
            reportableId: { [Op.eq]: id },
            reportableType: { [Op.eq]: 'Post' }
          }
        },
        {
          [Op.and]: {
            reportableId: { [Op.in]: commentIds },
            reportableType: { [Op.eq]: 'Comment' }
          }
        }
      ]
    }
  })

  await app.dbi.models.Comment.destroy({
    where: {
      id: { [Op.in]: commentIds }
    }
  })

  await post.destroy()

  res.json({
    status: 200
  }).status(200)
})

// @ts-ignore
app.post('/posts/:id/comments', rejectIfNotAuthenticated(), json(), async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const postExists = (await app.dbi.models.Post.count({
    where: {
      id: { [Op.eq]: id }
    }
  })) === 1

  if (!postExists) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const content = validator.trim(req.body?.content ?? '')
  const parentId = validator.trim(req.body?.parentId ?? '')

  if (!content) {
    error('content', 'required')
  }
  if (!validator.isLength(content, { max: 4096 })) {
    error('content', 'max:4096')
  }

  if (parentId) {
    if (!isValid(parentId)) {
      error('parentId', 'ulid')
      return
    }
    const parentExists = (await app.dbi.models.Comment.count({
      where: {
        id: { [Op.eq]: parentId }
      }
    })) === 1
    if (!parentExists) {
      error('parentId', 'exists')
    }
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  const comment = await app.dbi.models.Comment.create({
    id: ulid(),
    postId: id,
    userId: req._session.id() as string,
    parentId: parentId ? parentId: undefined,
    content: content
  })

  res.json({
    status: 200,
    comment: comment
  }).status(200)
})

// @ts-ignore
app.patch('/posts/:pid/comments/:cid', rejectIfNotAuthenticated(), json(), async (req: Request, res: Response) => {
  const postId = req.params.pid as string
  const commentId = req.params.cid as string
  if (!isValid(postId) || !isValid(commentId)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const comment = await app.dbi.models.Comment.findOne({
    where: {
      [Op.and]: {
        id: { [Op.eq]: commentId },
        postId: { [Op.eq]: postId }
      }
    },
    attributes: [
      'id', 'postId', 'userId'
    ]
  })

  if (!comment) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  if (req._session.id() !== comment.userId) {
    res.json({
      status: 403
    }).status(403)
  }

  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const content = validator.trim(req.body?.content ?? '')

  if (!content) {
    error('content', 'required')
  }
  if (!validator.isLength(content, { max: 4096 })) {
    error('content', 'max:4096')
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  await comment.update({
    content: content
  })

  res.json({
    status: 200,
    comment: comment
  }).status(200)
})

// @ts-ignore
app.delete('/posts/:pid/comments/:cid', rejectIfNotAuthenticated(), json(), async (req: Request, res: Response) => {
  const postId = req.params.pid as string
  const commentId = req.params.cid as string
  if (!isValid(postId) || !isValid(commentId)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  const comment = await app.dbi.models.Comment.findOne({
    where: {
      [Op.and]: {
        id: { [Op.eq]: commentId },
        postId: { [Op.eq]: postId }
      }
    },
    attributes: [
      'id', 'postId', 'userId'
    ]
  })

  if (!comment) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  await app.dbi.models.Report.destroy({
    where: {
      [Op.and]: {
        reportableId: { [Op.eq]: commentId },
        reportableType: { [Op.eq]: 'Comment' }
      }
    }
  })

  await comment.destroy()

  res.json({
    status: 200
  }).status(200)
})

// @ts-ignore
app.post('/report', rejectIfNotAuthenticated(), json(), async (req: Request, res: Response) => {
  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const reportableId = validator.trim(req.body?.reportableId ?? '')
  const reportableType = validator.trim(req.body?.reportableType ?? '')
  const reason = validator.trim(req.body?.reason ?? '')

  const isValidUlid = isValid(reportableId)
  if (!reportableId) {
    error('reportableId', 'required')
  } else if (!isValidUlid) {
    error('reportableId', 'ulid')
  }

  if (!reportableType) {
    error('reportableType', 'required')
  }

  if (reportableType === 'Post') {
    if (isValidUlid) {
      const postExists = (await app.dbi.models.Post.count({
        where: {
          id: {[Op.eq]: reportableId}
        }
      })) === 1
      if (!postExists) {
        error('reportableId', 'exists:posts,id')
      }
    }
  } else if (reportableType === 'Comment') {
    if (isValidUlid) {
      const commentExists = (await app.dbi.models.Comment.count({
        where: {
          id: {[Op.eq]: reportableId}
        }
      })) === 1
      if (!commentExists) {
        error('reportableId', 'exists:comments,id')
      }
    }
  } else {
    error('reportableType', 'in:Post,Comment')
  }

  if (!reason) {
    error('reason', 'required')
  }
  if (!validator.isLength(reason, { min: 10, max: 255 })) {
    error('reason', 'range:10,255')
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  const userId = req._session.id() as string
  const report = await app.dbi.models.Report.create({
    id: ulid(),
    reportableId: reportableId,
    reportableType: reportableType as unknown as 'Post'|'Comment',
    reportedBy: userId,
    reason: reason
  })

  res.json({
    status: 200
  }).status(200)
})

// @ts-ignore
app.get('/users/:id/reports', rejectIfNotAuthenticated(), rejectIfNotMod(), async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  if (id === req._session.id()) {
    res.json({
      status: 403
    }).status(403)
    return
  }

  const user = await app.dbi.models.User.findOne({
    where: {
      id: { [Op.eq]: id }
    }
  })

  if (!user) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  const reports = await app.dbi.models.Report.findAll({
    include: [
      {
        model: app.dbi.models.Post,
        as: 'post',
        attributes: [
          'id', 'userId'
        ]
      },
      {
        model: app.dbi.models.Comment,
        as: 'comment',
        attributes: [
          'id', 'userId'
        ]
      },
      {
        model: app.dbi.models.User,
        as: 'reporter',
        attributes: [
          'id', 'username'
        ]
      }
    ],
    where: {
      [Op.or]: [
        {
            '$post.id$': { [Op.not]: null },
            '$post.user_id$': { [Op.eq]: id }
        },
        {
            '$comment.id$': { [Op.not]: null },
            '$comment.user_id$': { [Op.eq]: id }
        }
      ],
      isActive: { [Op.is]: true }
    }
  })

  res.json({
    status: 200,
    user: user,
    reports: reports
  }).status(200)
})

// @ts-ignore
app.get('/users/:id/rulings', rejectIfNotAuthenticated(), rejectIfNotMod(), async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  if (id === req._session.id()) {
    res.json({
      status: 403
    }).status(403)
    return
  }

  const user = await app.dbi.models.User.findOne({
    where: {
      id: { [Op.eq]: id }
    }
  })

  if (!user) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  const rulings = await app.dbi.models.Ruling.findAll({
    include: {
      model: app.dbi.models.User,
      as: 'reviewer'
    },
    where: {
      userId: { [Op.eq]: id }
    }
  })

  res.json({
    status: 200,
    user: user,
    rulings: rulings
  }).status(200)
})

// @ts-ignore
app.post('/users/:id/rulings', rejectIfNotAuthenticated(), rejectIfNotMod(), json(), async (req: Request, res: Response) => {
  const id = req.params.id as string
  if (!isValid(id)) {
    res.json({
      status: 400
    }).status(400)
    return
  }

  if (id === req._session.id()) {
    res.json({
      status: 403
    }).status(403)
    return
  }

  const user = await app.dbi.models.User.findOne({
    where: {
      id: {[Op.eq]: id}
    }
  })

  if (!user) {
    res.json({
      status: 404
    }).status(404)
    return
  }

  const errors: Record<string, string[]> = {}
  const error = (field: string, err: string) => {
    if (errors[field] === undefined) {
      errors[field] = [err]
    } else {
      errors[field].push(err)
    }
  }

  const reason = validator.trim(req.body?.reason ?? '')
  const type = validator.trim(req.body?.type ?? '')
  const until = validator.trim(req.body?.until ?? '')

  if (!reason) {
    error('reason', 'required')
  }
  if (!validator.isLength(reason, { min: 10, max: 255 })) {
    error('reason', 'max:10,255')
  }

  if (!type) {
    error('type', 'required')
  }
  if (type !== 'NONE' && type !== 'WARN' && type !== 'SUSP' && type !== 'BAN') {
    error('type', 'in:NONE,WARN,SUSP,BAN')
  }

  if (!until) {
    error('until', 'required')
  }

  let untilDate: Temporal.Instant|null = null
  try {
    untilDate = Temporal.Instant.from(until)
  } catch (e) {
    if (e instanceof RangeError) {
      error('until', 'date')
    }
  }

  if (!untilDate || Temporal.Instant.compare(untilDate, Temporal.Now.instant()) !== 1) {
    error('until', 'future')
  }

  if (Object.keys(errors).length) {
    res.json({
      status: 400,
      errors: errors
    }).status(400)
    return
  }

  const ruling = type === 'NONE'
    ? null
    : await app.dbi.models.Ruling.create({
      id: ulid(),
      type: type as unknown as 'WARN'|'SUSP'|'BAN',
      reason: reason,
      appliedBy: req._session.id() as string,
      userId: user.id,
      isActive: true,
      activeUntil: (untilDate as Temporal.Instant).toString()
    })

  const reports = await app.dbi.models.Report.findAll({
    include: [
      {
        model: app.dbi.models.Post,
        as: 'post',
        attributes: [
          'id', 'userId'
        ]
      },
      {
        model: app.dbi.models.Comment,
        as: 'comment',
        attributes: []
      },
      {
        model: app.dbi.models.User,
        as: 'reporter',
        attributes: []
      }
    ],
    where: {
      [Op.or]: [
        {
          '$post.id$': { [Op.not]: null },
          '$post.user_id$': { [Op.eq]: id }
        },
        {
          '$comment.id$': { [Op.not]: null },
          '$comment.user_id$': { [Op.eq]: id }
        }
      ],
      isActive: { [Op.is]: true }
    },
    attributes: [
      'id'
    ]
  })

  const reportIds = reports.map(e => e.id)

  await app.dbi.models.Report.update({
    isActive: false,
    consideredBy: req._session.id()
  }, {
    where: {
      id: { [Op.in]: reportIds }
    }
  })

  res.json({
    status: 200,
    ruling: ruling
      ? {
          ...ruling.get(),
          user: user,
          reviewer: await req._session.user() as User
        }
      : null
  }).status(200)
})

app.listen(3000)