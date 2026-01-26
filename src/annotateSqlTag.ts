import { declare } from '@babel/helper-plugin-utils';
import { type Visitor } from '@babel/traverse';
// eslint-disable-next-line id-length
import * as t from '@babel/types';
import path from 'node:path';

export default declare((api) => {
  api.assertVersion(7);

  const visitor: Visitor = {
    TaggedTemplateExpression(tagPath) {
      const tag = tagPath.node.tag;

      // Check if it's a sql.type() or sql.typeAlias() tagged template
      if (!t.isCallExpression(tag)) {
        return;
      }

      const callee = tag.callee;

      if (!t.isMemberExpression(callee)) {
        return;
      }

      if (!t.isIdentifier(callee.object, { name: 'sql' })) {
        return;
      }

      if (
        !t.isIdentifier(callee.property, { name: 'type' }) &&
        !t.isIdentifier(callee.property, { name: 'typeAlias' })
      ) {
        return;
      }

      // We found a sql.type() or sql.typeAlias() tagged template
      const quasi = tagPath.node.quasi;

      if (!quasi.quasis.length) {
        return;
      }

      // Get the location information
      const filename = this.filename || 'unknown';
      const relativePath = path.relative(process.cwd(), filename);

      // Find the nearest function (could be FunctionDeclaration, FunctionExpression, ArrowFunctionExpression)
      let currentPath = tagPath;
      let functionName = null;

      while (currentPath.parentPath) {
        currentPath = currentPath.parentPath;

        // Check for function declarations (named functions)
        if (currentPath.isFunctionDeclaration() && currentPath.node.id) {
          functionName = currentPath.node.id.name;
          break;
        }

        // Check for arrow functions or function expressions assigned to variables
        if (
          (currentPath.isArrowFunctionExpression() ||
            currentPath.isFunctionExpression()) &&
          currentPath.parentPath.isVariableDeclarator() &&
          t.isIdentifier(currentPath.parentPath.node.id)
        ) {
          functionName = currentPath.parentPath.node.id.name;
          break;
        }

        // Check for method definitions in classes or objects
        if (
          currentPath.isObjectMethod() &&
          t.isIdentifier(currentPath.node.key)
        ) {
          functionName = currentPath.node.key.name;
          break;
        }

        // Check for class methods
        if (
          currentPath.isClassMethod() &&
          t.isIdentifier(currentPath.node.key)
        ) {
          functionName = currentPath.node.key.name;
          break;
        }

        // Check for named function expressions
        if (currentPath.isFunctionExpression() && currentPath.node.id) {
          functionName = currentPath.node.id.name;
          break;
        }
      }

      // Add comment with location to the SQL template
      const firstQuasi = quasi.quasis[0];

      // Skip if already annotated
      if (firstQuasi.value.raw.trim().startsWith('/*route=')) {
        return;
      }

      // Create the annotation with both route and action
      const annotation = functionName
        ? `/*route='${relativePath}',action='${functionName}'*/\n`
        : `/*route='${relativePath}'*/\n`;

      // Add the annotation to the beginning of the first template element
      firstQuasi.value.raw = annotation + firstQuasi.value.raw;
      firstQuasi.value.cooked = annotation + (firstQuasi.value.cooked || '');
    },
  };

  return {
    name: 'annotate-sql-tag',
    visitor,
  };
});
