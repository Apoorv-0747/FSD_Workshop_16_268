import Department from '../models/Department.js';
import Employee from '../models/Employee.js';

// @desc    Get all departments with employee counts
// @route   GET /api/departments
// @access  Private
export const getDepartments = async (req, res, next) => {
  try {
    const [departments, counts] = await Promise.all([
      Department.find()
        .populate('manager', 'name employeeId email designation')
        .sort({ name: 1 }),
      Employee.aggregate([
        { $match: { department: { $ne: null } } },
        {
          $group: {
            _id: '$department',
            totalEmployees: { $sum: 1 },
            activeEmployees: {
              $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c]));

    const data = departments.map((dept) => {
      const stats = countMap.get(String(dept._id)) || { totalEmployees: 0, activeEmployees: 0 };
      return {
        ...dept.toObject(),
        employeeCount: stats.totalEmployees,
        activeCount: stats.activeEmployees,
      };
    });

    res.json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single department with its employees
// @route   GET /api/departments/:id
// @access  Private
export const getDepartmentById = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id).populate(
      'manager',
      'name employeeId email designation'
    );

    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    const employees = await Employee.find({ department: department._id })
      .populate('user', 'role status')
      .select('employeeId name email phone designation status employmentType joiningDate user')
      .sort({ name: 1 });

    res.json({
      success: true,
      data: {
        ...department.toObject(),
        employees,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create department
// @route   POST /api/departments
// @access  Private (admin)
export const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, manager, budget } = req.body;

    const department = await Department.create({
      name,
      code: code.toUpperCase(),
      description: description || '',
      manager: manager || null,
      budget: budget || 0,
    });

    // If manager assigned, link manager's department if empty
    if (manager) {
      await Employee.findByIdAndUpdate(manager, { department: department._id });
    }

    const populated = await Department.findById(department._id).populate(
      'manager',
      'name employeeId email designation'
    );

    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: { ...populated.toObject(), employeeCount: 0, activeCount: 0 },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update department
// @route   PUT /api/departments/:id
// @access  Private (admin)
export const updateDepartment = async (req, res, next) => {
  try {
    const { name, code, description, manager, budget } = req.body;
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    if (name !== undefined) department.name = name;
    if (code !== undefined) department.code = code.toUpperCase();
    if (description !== undefined) department.description = description;
    if (manager !== undefined) department.manager = manager || null;
    if (budget !== undefined) department.budget = budget;

    await department.save();

    const populated = await Department.findById(department._id).populate(
      'manager',
      'name employeeId email designation'
    );

    const employeeCount = await Employee.countDocuments({ department: department._id });

    res.json({
      success: true,
      message: 'Department updated successfully',
      data: { ...populated.toObject(), employeeCount },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete department
// @route   DELETE /api/departments/:id
// @access  Private (admin)
export const deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    await Employee.updateMany({ department: department._id }, { $set: { department: null } });
    await department.deleteOne();

    res.json({ success: true, message: 'Department deleted successfully' });
  } catch (error) {
    next(error);
  }
};
